import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import { getDatabaseConfig } from "@/server/env";
import { SCHEMA_STATEMENTS } from "@/server/schema-sql";
import * as schema from "@/server/schema";

let pool: mysql.Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool() {
  if (pool) return pool;
  const config = getDatabaseConfig();
  pool = config.ssl
    ? mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        waitForConnections: true,
        connectionLimit: 8,
        ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true },
      })
    : mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        waitForConnections: true,
        connectionLimit: 8,
      });
  return pool;
}

async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = getPool();
      for (const statement of SCHEMA_STATEMENTS) {
        await client.query(statement);
      }
    })();
  }
  await schemaReady;
}

export async function getDb() {
  await ensureSchema();
  return drizzle(getPool(), { schema, mode: "default" });
}
