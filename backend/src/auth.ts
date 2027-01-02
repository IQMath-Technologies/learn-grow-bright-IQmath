import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { eq } from "drizzle-orm";
import { PlatformError } from "@/server/platform/errors";
import { countAttempt } from "@/server/platform/limits";

import { siteConfig } from "@/lib/site-config";
import { getDb, getRawDb } from "@/server/db";
import { getAppUrl, getEnv, isLocalDev } from "@/server/env";
import { authRateLimits, userAccounts, users, userSessions, userVerifications } from "@/server/platform-schema";
import { resetPassword, verifyEmail } from "@/server/platform/emails";
import { queueEmail, wakeMailer, type EmailContent } from "@/server/platform/mailer";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function authSecret() {
  const secret = getEnv("BETTER_AUTH_SECRET");
  if (secret) return secret;
  if (isLocalDev()) return "local-development-secret-that-is-not-used-in-production";
  throw new Error("Set BETTER_AUTH_SECRET to a long random value.");
}

async function sendNow(to: string, content: EmailContent) {
  await queueEmail(await getDb(), to, content);
  wakeMailer();
}

function createAuth() {
  return betterAuth({
    appName: siteConfig.name,
    baseURL: getAppUrl(),
    secret: authSecret(),
    database: drizzleAdapter(getRawDb(), {
      provider: "mysql",
      transaction: false,
      schema: {
        user: users,
        session: userSessions,
        account: userAccounts,
        verification: userVerifications,
        rateLimit: authRateLimits,
      },
    }),
    advanced: {
      database: { generateId: () => crypto.randomUUID() },
      cookiePrefix: "platform",
      // Cloudflare sets the first one; the second covers Render without Cloudflare.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 30 * MINUTE,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendNow(user.email, resetPassword(user.name, url));
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, url }) => {
        await sendNow(user.email, verifyEmail(user.name, url));
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: MINUTE,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 5 * MINUTE, max: 300 },
        "/sign-up/email": { window: HOUR, max: 300 },
        "/request-password-reset": { window: HOUR, max: 60 },
        "/send-verification-email": { window: HOUR, max: 60 },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        let operation: string;
        let max: number;
        let windowMinutes: number;

        switch (ctx.path) {
          case "/sign-in/email":
            operation = "login";
            max = 10;
            windowMinutes = 15;
            break;

          case "/request-password-reset":
            operation = "password-reset";
            max = 5;
            windowMinutes = 60;
            break;

          case "/send-verification-email":
            operation = "verification";
            max = 5;
            windowMinutes = 60;
            break;

          default:
            return;
        }

        const email: unknown = ctx.body?.email;

        if (typeof email !== "string" || !email.trim()) {
          return;
        }

        const normalizedEmail = email.trim().toLowerCase();

        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(normalizedEmail),
        );

        const emailHash = Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");

        try {
          await countAttempt(
            await getDb(),
            `auth:${operation}:${emailHash}`,
            { max, windowMinutes },
          );
        } catch (error) {
          if (
            error instanceof PlatformError &&
            error.code === "too_many"
          ) {
            throw new APIError("TOO_MANY_REQUESTS", {
              message: "Too many attempts. Wait a while and try again.",
            });
          }

          throw error;
        }
      }),
    },
    // Lets server functions pass on a refreshed session cookie. Must stay the last plugin.
    plugins: [tanstackStartCookies()],
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const db = await getDb();
            const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
            if (user?.blockedAt || user?.deletedAt) {
              throw new APIError("FORBIDDEN", { message: "This account is blocked. Contact support." });
            }
          },
        },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | null = null;

export async function getAuth() {
  // Makes sure the tables exist before Better Auth reads them.
  await getDb();
  auth ??= createAuth();
  return auth;
}
