import { timingSafeEqual } from "node:crypto";

import { getAppUrl, getEnv } from "@/server/env";

// Used only when the site runs on two servers (see "Two servers" in README.md). The backend then
// answers nobody except the frontend server, which proves itself with BACKEND_KEY.

function sameKey(given: string | null, expected: string) {
  const a = Buffer.from(given ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The request as the visitor made it to the public address, or the answer that refuses it. */
export function openFrontDoor(request: Request): Request | Response {
  const url = new URL(request.url);
  // The hosting service asks this without a key.
  if (url.pathname === "/api/health") return request;

  const key = getEnv("BACKEND_KEY");
  if (!key) {
    console.error("Set BACKEND_KEY on the backend server.");
    return new Response("Not ready", { status: 503 });
  }
  if (!sameKey(request.headers.get("x-backend-key"), key))
    return new Response("Forbidden", { status: 403 });
  if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/_serverFn/")) {
    return new Response("Not found", { status: 404 });
  }

  // Login limits, cookies and the check against other sites all look at these.
  const headers = new Headers(request.headers);
  const ip = headers.get("x-visitor-ip");
  for (const name of [
    "x-backend-key",
    "x-visitor-ip",
    "cf-connecting-ip",
    "true-client-ip",
    "x-forwarded-for",
  ]) {
    headers.delete(name);
  }
  if (ip) headers.set("cf-connecting-ip", ip);
  const withBody = request.method !== "GET" && request.method !== "HEAD" && request.body;
  return new Request(getAppUrl() + url.pathname + url.search, {
    method: request.method,
    headers,
    signal: request.signal,
    ...(withBody ? { body: request.body, duplex: "half" } : {}),
  });
}
