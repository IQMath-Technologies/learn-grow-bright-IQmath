import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import mysql from "mysql2/promise";

import { runMigrations } from "../src/server/migrations.ts";

function readEnvFile() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const index = trimmed.indexOf("=");
      if (index <= 0) continue;
      const key = trimmed.slice(0, index);
      const value = trimmed.slice(index + 1);
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // Local .env is optional when the process already has the keys.
  }
}

function readLocalMysql() {
  try {
    return JSON.parse(readFileSync(resolve(process.cwd(), ".local/mysql.json"), "utf8"));
  } catch {
    return null;
  }
}

function databaseConfig() {
  const host = process.env.TIDB_HOST?.trim();
  const user = process.env.TIDB_USER?.trim();
  const database = process.env.TIDB_DATABASE?.trim();
  if (host && user && database) {
    const sslFlag = process.env.TIDB_ENABLE_SSL?.trim();
    return {
      host,
      port: Number(process.env.TIDB_PORT || 4000),
      user,
      password: process.env.TIDB_PASSWORD ?? "",
      database,
      ssl: sslFlag ? sslFlag === "true" : host.includes("tidbcloud.com"),
    };
  }
  const local = readLocalMysql();
  if (local) return { ...local, ssl: false };
  throw new Error("Set TiDB keys in .env, or start the local MySQL fallback with npm run db:local.");
}

readEnvFile();
const config = databaseConfig();
const connection = await mysql.createConnection({
  host: config.host,
  port: config.port,
  user: config.user,
  password: config.password,
  database: config.database,
  ssl: config.ssl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  multipleStatements: false,
});

const applied = await runMigrations(connection);
await connection.end();
const target = `${config.host}:${config.port}/${config.database}`;
console.log(applied.length > 0 ? `Applied ${applied.join(", ")} on ${target}` : `${target} is already up to date`);
