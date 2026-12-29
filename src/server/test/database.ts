import mysql from "mysql2/promise";
import { vi } from "vitest";

import type { ProfileInput } from "@/lib/platform/types";
import { createDb, createPool, type Database } from "@/server/db";
import { getDatabaseConfig } from "@/server/env";
import { runMigrations } from "@/server/migrations";
import { users } from "@/server/platform-schema";
import type { Viewer } from "@/server/platform/viewer";

/** An empty database of its own for one test file, removed afterwards. */
export async function openTestDatabase() {
  const config = getDatabaseConfig();
  const name = `test_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
  const admin = await mysql.createConnection({ host: config.host, port: config.port, user: config.user, password: config.password });
  await admin.query(`CREATE DATABASE ${name}`);
  const pool = createPool({ ...config, database: name });
  const applied = await runMigrations(pool);
  return {
    db: createDb(pool),
    pool,
    applied,
    close: async () => {
      await pool.end();
      await admin.query(`DROP DATABASE ${name}`);
      await admin.end();
    },
  };
}

let counter = 0;

export async function addUser(db: Database, name: string, options: { verified?: boolean } = {}): Promise<Viewer> {
  counter += 1;
  const now = new Date();
  const viewer = {
    id: crypto.randomUUID(),
    name,
    email: `${name.toLowerCase().replaceAll(" ", ".")}.${counter}@example.test`,
    emailVerified: options.verified ?? true,
  };
  await db.insert(users).values({ ...viewer, createdAt: now, updatedAt: now });
  return viewer;
}

export function studentProfile(viewer: Viewer, changes: Partial<ProfileInput> = {}): ProfileInput {
  return {
    name: viewer.name,
    occupation: "student",
    institution: "Test College",
    course: "Computer Science",
    graduationYear: 2028,
    dateOfBirth: "2005-06-15",
    ...changes,
  };
}

/** Moves only the clock the code reads. Timers keep working, which the database driver needs. */
export function setClock(moment: string) {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(moment) });
}
