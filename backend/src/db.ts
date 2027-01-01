import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as courseSchema from "@/server/courses/schema";

import { getDatabaseConfig, type DatabaseConfig } from "@/server/env";
import { runMigrations } from "@/server/migrations";
import * as platformSchema from "@/server/platform-schema";
import * as adminSchema from "@/server/schema";

const schema = {
  ...adminSchema,
  ...platformSchema,
  ...courseSchema,
};

export function createPool(config: DatabaseConfig) {
  return mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    waitForConnections: true,
    connectionLimit: 8,
    connectTimeout: 10_000,
    // Without this, mysql2 writes Date values in the server's local time zone.
    timezone: "Z",
    ...(config.ssl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
  });
}

export function createDb(pool: mysql.Pool) {
  return drizzle(pool, { schema, mode: "default" });
}

export type Database = ReturnType<typeof createDb>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
/** Either the database or an open transaction, for helpers that work in both. */
export type Db = Database | Transaction;

/**
 * Opens a transaction that sees other people's committed changes as soon as it holds a lock.
 * TiDB's default level keeps reading the state from the start of the transaction, so a check made
 * after waiting for a lock (is the team full? is it still open?) would use old numbers.
 */
export function inTransaction<T>(db: Database, work: (tx: Transaction) => Promise<T>) {
  return db.transaction(work, { isolationLevel: "read committed" });
}

let pool: mysql.Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool() {
  pool ??= createPool(getDatabaseConfig());
  return pool;
}

async function migrate() {
  try {
    await runMigrations(getPool());
  } catch (error) {
    // Forget the failure so the next request tries again once the database is back.
    schemaReady = null;
    console.error("Database is not ready:", error);
    throw error;
  }
}

/** The database without waiting for migrations. Only for wiring that must be synchronous. */
export function getRawDb() {
  return createDb(getPool());
}

export async function getDb() {
  schemaReady ??= migrate();
  await schemaReady;
  return getRawDb();
}

export async function pingDb() {
  await getDb();
  await getPool().query("SELECT 1");
}
