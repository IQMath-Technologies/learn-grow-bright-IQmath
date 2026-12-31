import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { hashPassword, randomSalt, verifyPassword } from "@/server/crypto";
import { adminSessions, adminUsers } from "@/server/schema";
import { openTestDatabase } from "@/server/test/database";

const cookieJar = new Map<string, string>();
const cookieWrites: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
const dbState: { current: Awaited<ReturnType<typeof openTestDatabase>>["db"] | null } = { current: null };

vi.mock("@tanstack/react-start/server", () => ({
  getCookie: (name: string) => cookieJar.get(name),
  setCookie: (name: string, value: string, options: Record<string, unknown>) => {
    cookieJar.set(name, value);
    cookieWrites.push({ name, value, options });
  },
  deleteCookie: (name: string) => {
    cookieJar.delete(name);
  },
  getRequest: () => ({
    url: "http://localhost:8080/admin/login",
    headers: new Headers({ "user-agent": "vitest", "x-forwarded-for": "203.0.113.40" }),
  }),
}));

vi.mock("@/server/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/db")>();
  return {
    ...actual,
    getDb: async () => {
      if (!dbState.current) throw new Error("Test database is not ready.");
      return dbState.current;
    },
  };
});

const BOOTSTRAP_EMAIL = "bootstrap.admin@example.test";
const BOOTSTRAP_PASSWORD = "BootstrapPass1";

describe("Admin bootstrap and login", () => {
  let testDb!: Awaited<ReturnType<typeof openTestDatabase>>;

  beforeAll(async () => {
    testDb = await openTestDatabase();
    dbState.current = testDb.db;
  });

  afterAll(async () => {
    dbState.current = null;
    await testDb.close();
  });

  beforeEach(() => {
    cookieJar.clear();
    cookieWrites.length = 0;
    process.env["ADMIN_BOOTSTRAP_EMAIL"] = BOOTSTRAP_EMAIL;
    process.env["ADMIN_BOOTSTRAP_PASSWORD"] = BOOTSTRAP_PASSWORD;
  });

  it("creates the first Super Admin from environment credentials", async () => {
    const { bootstrapSuperAdmin } = await import("@/server/admin-auth");
    await bootstrapSuperAdmin();

    const rows = await testDb.db.select().from(adminUsers);
    expect(rows).toHaveLength(1);
    const admin = rows[0];
    expect(admin?.email).toBe(BOOTSTRAP_EMAIL);
    expect(admin?.role).toBe("super_admin");
    expect(admin?.status).toBe("active");
    expect(admin?.passwordHash).toBeTruthy();
    expect(admin?.passwordSalt).toBeTruthy();
    expect(admin?.passwordHash).not.toBe(BOOTSTRAP_PASSWORD);
    if (!admin) throw new Error("Bootstrap did not create a Super Admin.");
    expect(await verifyPassword(BOOTSTRAP_PASSWORD, admin.passwordSalt, admin.passwordHash)).toBe(true);
  });

  it("logs in with the configured credentials and starts an admin session", async () => {
    const { loginAdmin } = await import("@/server/admin-auth");
    const { readAdminSession } = await import("@/server/admin-session");

    const result = await loginAdmin("Bootstrap.Admin@Example.Test", BOOTSTRAP_PASSWORD);
    expect(result).toEqual({
      user: expect.objectContaining({
        email: BOOTSTRAP_EMAIL,
        role: "super_admin",
      }),
    });
    expect(JSON.stringify(result)).not.toContain(BOOTSTRAP_PASSWORD);
    expect(JSON.stringify(result)).not.toContain("password");

    const cookie = cookieWrites.at(-1);
    expect(cookie?.name).toBe("iqmath_admin_session");
    expect(cookie?.options["httpOnly"]).toBe(true);
    expect(cookie?.value).toBeTruthy();

    const session = await readAdminSession();
    expect(session?.email).toBe(BOOTSTRAP_EMAIL);
    expect(session?.role).toBe("super_admin");

    const sessions = await testDb.db.select().from(adminSessions);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.tokenHash).toBeTruthy();
    expect(sessions[0]?.tokenHash).not.toBe(cookie?.value);
  });

  it("rejects an incorrect password", async () => {
    const { loginAdmin } = await import("@/server/admin-auth");
    const result = await loginAdmin(BOOTSTRAP_EMAIL, "wrong-password");
    expect(result).toEqual({ error: "Invalid email or password." });
  });

  it("does not change an existing Super Admin when bootstrap runs again", async () => {
    const existing = (await testDb.db.select().from(adminUsers).where(eq(adminUsers.email, BOOTSTRAP_EMAIL)).limit(1))[0];
    if (!existing) throw new Error("Expected the bootstrapped Super Admin to exist.");

    process.env["ADMIN_BOOTSTRAP_EMAIL"] = "other.admin@example.test";
    process.env["ADMIN_BOOTSTRAP_PASSWORD"] = "DifferentPass1";
    const { bootstrapSuperAdmin, loginAdmin } = await import("@/server/admin-auth");
    await bootstrapSuperAdmin();

    const rows = await testDb.db.select().from(adminUsers);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(existing.id);
    expect(rows[0]?.email).toBe(existing.email);
    expect(rows[0]?.passwordHash).toBe(existing.passwordHash);
    expect(rows[0]?.passwordSalt).toBe(existing.passwordSalt);

    const otherLogin = await loginAdmin("other.admin@example.test", "DifferentPass1");
    expect(otherLogin).toEqual({ error: "Invalid email or password." });
    const originalLogin = await loginAdmin(BOOTSTRAP_EMAIL, BOOTSTRAP_PASSWORD);
    expect(originalLogin).toHaveProperty("user");
  });

  it("does not create a Super Admin when bootstrap credentials are missing", async () => {
    await testDb.db.delete(adminSessions);
    await testDb.db.delete(adminUsers);
    process.env["ADMIN_BOOTSTRAP_EMAIL"] = "";
    process.env["ADMIN_BOOTSTRAP_PASSWORD"] = "";

    const { bootstrapSuperAdmin, loginAdmin } = await import("@/server/admin-auth");
    await bootstrapSuperAdmin();
    expect(await testDb.db.select().from(adminUsers)).toHaveLength(0);

    const result = await loginAdmin(BOOTSTRAP_EMAIL, BOOTSTRAP_PASSWORD);
    expect(result).toEqual({ error: "Invalid email or password." });
  });

  it("keeps a manually created Super Admin unchanged", async () => {
    await testDb.db.delete(adminSessions);
    await testDb.db.delete(adminUsers);
    const salt = randomSalt();
    const createdAt = new Date().toISOString();
    await testDb.db.insert(adminUsers).values({
      id: "existing-super-admin",
      email: "kept.admin@example.test",
      name: "Kept Admin",
      passwordHash: await hashPassword("KeptPassword1", salt),
      passwordSalt: salt,
      role: "super_admin",
      status: "active",
      createdAt,
      updatedAt: createdAt,
      lastLoginAt: null,
    });

    process.env["ADMIN_BOOTSTRAP_EMAIL"] = BOOTSTRAP_EMAIL;
    process.env["ADMIN_BOOTSTRAP_PASSWORD"] = BOOTSTRAP_PASSWORD;
    const { bootstrapSuperAdmin, loginAdmin } = await import("@/server/admin-auth");
    await bootstrapSuperAdmin();

    const rows = await testDb.db.select().from(adminUsers);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.email).toBe("kept.admin@example.test");
    expect(await loginAdmin(BOOTSTRAP_EMAIL, BOOTSTRAP_PASSWORD)).toEqual({ error: "Invalid email or password." });
    expect(await loginAdmin("kept.admin@example.test", "KeptPassword1")).toHaveProperty("user");
  });
});
