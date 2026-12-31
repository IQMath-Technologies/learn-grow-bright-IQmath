import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { eq } from "drizzle-orm";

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
        "/sign-in/email": { window: 5 * MINUTE, max: 10 },
        "/sign-up/email": { window: HOUR, max: 20 },
        "/request-password-reset": { window: HOUR, max: 5 },
        "/send-verification-email": { window: HOUR, max: 5 },
      },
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
