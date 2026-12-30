import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { getRequest } from "@tanstack/react-start/server";

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

let envFileLoaded = false;

function loadLocalEnvFile() {
  if (envFileLoaded) return;
  envFileLoaded = true;
  if (typeof process === "undefined" || !process.versions?.node) return;
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  process.loadEnvFile(envPath);
}

function processEnvValue(key: string) {
  if (typeof process === "undefined") return null;
  loadLocalEnvFile();
  const value = process.env[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readLocalMysqlConfig(): DatabaseConfig | null {
  if (typeof process === "undefined" || !process.versions?.node) return null;
  try {
    const raw = readFileSync(resolve(process.cwd(), ".local/mysql.json"), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const host = typeof parsed["host"] === "string" ? parsed["host"] : null;
    const user = typeof parsed["user"] === "string" ? parsed["user"] : null;
    const database = typeof parsed["database"] === "string" ? parsed["database"] : null;
    const port = typeof parsed["port"] === "number" ? parsed["port"] : Number(parsed["port"]);
    const password = typeof parsed["password"] === "string" ? parsed["password"] : "";
    if (!host || !user || !database || !Number.isFinite(port)) return null;
    return { host, port, user, password, database, ssl: false };
  } catch {
    return null;
  }
}

export function getEnv(key: string) {
  return processEnvValue(key);
}

export async function getAdminSecret(key: "ADMIN_BOOTSTRAP_EMAIL" | "ADMIN_BOOTSTRAP_PASSWORD" | "ADMIN_SESSION_SECRET") {
  return processEnvValue(key);
}

export function getDatabaseConfig(): DatabaseConfig {
  const host = processEnvValue("TIDB_HOST");
  const user = processEnvValue("TIDB_USER");
  const database = processEnvValue("TIDB_DATABASE");
  const password = processEnvValue("TIDB_PASSWORD") ?? "";
  const portValue = processEnvValue("TIDB_PORT");
  const port = portValue ? Number(portValue) : 4000;
  if (host && user && database && Number.isFinite(port)) {
    const sslFlag = processEnvValue("TIDB_ENABLE_SSL");
    const ssl = sslFlag ? sslFlag === "true" : host.includes("tidbcloud.com");
    return { host, port, user, password, database, ssl };
  }
  const local = readLocalMysqlConfig();
  if (local) return local;
  throw new Error("Set TiDB connection keys, or start the local MySQL fallback with npm run db:local.");
}

export function getAppUrl() {
  return (processEnvValue("APP_URL") ?? "http://localhost:8080").replace(/\/+$/, "");
}

export function requestIsHttps() {
  const request: unknown = getRequest();
  if (!isRecord(request) || typeof request["url"] !== "string") return false;
  if (request["url"].startsWith("https://")) return true;
  const headers = request["headers"];
  if (!(headers instanceof Headers)) return false;
  return headers.get("x-forwarded-proto") === "https" || headers.get("cf-visitor")?.includes("https") === true;
}

export function requestIp() {
  const request: unknown = getRequest();
  if (!isRecord(request)) return "unknown";
  const headers = request["headers"];
  if (!(headers instanceof Headers)) return "unknown";
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("true-client-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export function requestUserAgent() {
  const request: unknown = getRequest();
  if (!isRecord(request)) return null;
  const headers = request["headers"];
  if (!(headers instanceof Headers)) return null;
  return headers.get("user-agent");
}

export function isLocalDev() {
  return typeof process !== "undefined" && process.env["NODE_ENV"] !== "production";
}
