import type { PlanId, UserProfile, UserRole } from "@/lib/session";
import { blankProfile } from "@/lib/session";

/**
 * Sample learner records that live only in this browser. The hidden learning and course admin
 * pages use them; real accounts are on the server and are managed under Admin > Accounts.
 */

const USERS_KEY = "iqmath.users";

export interface DemoLearner extends UserProfile {
  passwordHash: string;
}

async function hashPassword(password: string) {
  const data = new TextEncoder().encode(password);
  const buffer = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isDemoLearner(value: unknown): value is DemoLearner {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    "email" in value &&
    "name" in value &&
    "passwordHash" in value &&
    typeof value.id === "string" &&
    typeof value.email === "string" &&
    typeof value.name === "string" &&
    typeof value.passwordHash === "string"
  );
}

function slugHandle(value: string) {
  const handle = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return handle || "learner";
}

function uniqueHandle(users: DemoLearner[], base: string, ignoreId?: string) {
  let handle = slugHandle(base);
  let index = 2;
  while (users.some((entry) => entry.handle === handle && entry.id !== ignoreId)) {
    handle = `${slugHandle(base)}-${index}`;
    index += 1;
  }
  return handle;
}

function readUsers(): DemoLearner[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isDemoLearner) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: DemoLearner[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function withoutPassword({ passwordHash: _, ...user }: DemoLearner): UserProfile {
  return user;
}

export const demoLearners = {
  listUsers: () => readUsers().map(withoutPassword),

  findUserByEmail: (email: string) => {
    const found = readUsers().find((entry) => entry.email === email.trim().toLowerCase());
    return found ? withoutPassword(found) : null;
  },

  findPublicUser: (handle: string) => {
    const found = readUsers().find((entry) => entry.handle === handle && entry.isPublic);
    return found ? withoutPassword(found) : null;
  },

  adminDeleteUser: (id: string) => {
    const users = readUsers();
    if (!users.some((entry) => entry.id === id)) return "User not found.";
    writeUsers(users.filter((entry) => entry.id !== id));
    return null;
  },

  adminCreateUser: async (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    plan: PlanId;
    college: string;
  }) => {
    const users = readUsers();
    const email = input.email.trim().toLowerCase();
    if (users.some((entry) => entry.email === email)) return "An account with this email already exists.";
    if (input.password.length < 6) return "Use at least 6 characters for the password.";
    if (!input.name.trim() || !email) return "Name and email are required.";
    users.push({
      ...blankProfile({ id: crypto.randomUUID(), name: input.name.trim(), email }),
      passwordHash: await hashPassword(input.password),
      role: input.role,
      handle: uniqueHandle(users, input.name || email),
      college: input.college.trim(),
      plan: input.plan,
      onboarded: true,
    });
    writeUsers(users);
    return null;
  },

  adminResetPassword: async (id: string, password: string) => {
    if (password.length < 6) return "Use at least 6 characters for the password.";
    const users = readUsers();
    if (!users.some((entry) => entry.id === id)) return "User not found.";
    const passwordHash = await hashPassword(password);
    writeUsers(users.map((entry) => (entry.id === id ? { ...entry, passwordHash } : entry)));
    return null;
  },
};
