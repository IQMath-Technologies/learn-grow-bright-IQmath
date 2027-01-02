import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import mysql from "mysql2/promise";

// Starts the two builds as two servers and checks that they work as one site.
// Needs `npm run build`, `npm run build:frontend` and a test database in the TIDB_ settings.
// With --cloudflare it runs the `npm run build:cloudflare` build in Cloudflare's own local runtime.

const WRANGLER = "wrangler@4.177.0";
const onCloudflare = process.argv.includes("--cloudflare");
const frontBuild = onCloudflare ? ".output-cloudflare" : ".output-frontend";

const FRONT = "http://127.0.0.1:4700";
const BACK = "http://127.0.0.1:4701";
const KEY = "only-for-this-check";
const PUBLIC = "https://www.example.com";
const run = Date.now().toString(36);
const email = `two-${run}@example.com`;
const password = "password-for-check";
const messages = [];
let failed = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${`${detail}`.slice(0, 300)}`}`);
  if (!ok) failed += 1;
}

function start(script, env) {
  // Each server only gets its own settings, as on real hosting.
  const server = spawn(process.execPath, [script], {
    stdio: ["ignore", "ignore", "pipe"],
    env: {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      NODE_ENV: "production",
      ...env,
    },
  });
  server.stderr.on("data", (chunk) => messages.push(chunk.toString()));
  return server;
}

function startOnCloudflare() {
  const vars = ["--var", `BACKEND_URL:${BACK}`, "--var", `BACKEND_KEY:${KEY}`];
  const config = ["--config", ".output-cloudflare/server/wrangler.json"];
  const server = spawn(
    "npx",
    ["--yes", WRANGLER, "dev", ...config, "--ip", "127.0.0.1", "--port", "4700", ...vars],
    {
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
      env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" },
    },
  );
  for (const out of [server.stdout, server.stderr])
    out.on("data", (chunk) => messages.push(chunk.toString()));
  return server;
}

async function waitFor(address) {
  for (let i = 0; i < 120; i += 1) {
    const answer = await fetch(address).catch(() => null);
    if (answer?.ok) return;
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`${address} did not start`);
}

// Cloudflare names the visitor in its own header. Anything else a visitor sends must not count.
const address = (ip) =>
  onCloudflare
    ? { "cf-connecting-ip": ip, "x-forwarded-for": "192.0.2.99" }
    : { "x-forwarded-for": ip };
const visitor = (ip, more = {}) => ({
  ...address(ip),
  "x-forwarded-proto": "https",
  ...more,
});
const post = (path, body, ip, more) =>
  fetch(FRONT + path, {
    method: "POST",
    redirect: "manual",
    headers: visitor(ip, { "content-type": "application/json", origin: PUBLIC, ...more }),
    body: JSON.stringify(body),
  });
const page = (path, headers) => fetch(FRONT + path, { redirect: "manual", headers });

for (const file of [".output/server/index.mjs", `${frontBuild}/server/index.mjs`]) {
  if (!existsSync(file))
    throw new Error(
      `${file} is missing. Run npm run build and npm run build:${onCloudflare ? "cloudflare" : "frontend"}.`,
    );
}

const tidb = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => name.startsWith("TIDB_")),
);
const backend = start("backend/scripts/start-backend.mjs", {
  ...tidb,
  PORT: "4701",
  APP_URL: PUBLIC,
  BACKEND_KEY: KEY,
  BETTER_AUTH_SECRET: "a-long-secret-only-for-this-check-0123456789",
  ADMIN_SESSION_SECRET: "another-long-secret-only-for-this-check",
  ADMIN_BOOTSTRAP_EMAIL: "admin-check@example.com",
  ADMIN_BOOTSTRAP_PASSWORD: "only-for-this-check-1",
});
const frontend = onCloudflare
  ? startOnCloudflare()
  : start(".output-frontend/server/index.mjs", {
      PORT: "4700",
      BACKEND_URL: BACK,
      BACKEND_KEY: KEY,
    });

try {
  await waitFor(`${BACK}/api/health`);
  await waitFor(`${FRONT}/api/health`);

  const code = readdirSync(`${frontBuild}/server`, { recursive: true })
    .filter((name) => name.endsWith(".mjs"))
    .map((name) => readFileSync(join(`${frontBuild}/server`, name), "utf8"))
    .join("\n");
  check(
    "the frontend build has no database or login code",
    !/TIDB_HOST|ADMIN_SESSION_SECRET|mysql2|drizzle/.test(code),
  );

  check(
    "the backend refuses visitors",
    (await fetch(`${BACK}/api/auth/get-session`)).status === 403,
  );
  check(
    "the backend refuses a wrong key",
    (await fetch(`${BACK}/api/auth/get-session`, { headers: { "x-backend-key": "wrong" } }))
      .status === 403,
  );
  check(
    "the backend shows no pages",
    (await fetch(BACK, { headers: { "x-backend-key": KEY } })).status === 404,
  );

  const home = await page("/", visitor("198.51.100.1"));
  check("the home page opens", home.status === 200, home.status);
  check(
    "pictures open",
    (await page("/iqmath-logo.png")).headers.get("content-type") === "image/png",
  );
  const list = await page("/competitions", visitor("198.51.100.1"));
  check(
    "a page with data opens",
    list.status === 200 && !(await list.text()).includes("didn't load"),
    list.status,
  );
  const missing = await page("/competitions/no-such-competition", visitor("198.51.100.1"));
  check("a missing competition is not found", missing.status === 404, missing.status);
  const closed = await page("/dashboard", visitor("198.51.100.1"));
  check(
    "the dashboard asks for a login",
    (closed.headers.get("location") ?? "").startsWith("/login"),
    closed.status,
  );

  const joined = await post(
    "/api/auth/sign-up/email",
    { name: "Two Servers", email, password },
    "198.51.100.2",
  );
  const cookies = joined.headers.getSetCookie();
  check("sign-up works", joined.status === 200, await joined.text());
  check(
    "the login cookie is safe",
    /Secure/.test(cookies[0]) && /HttpOnly/.test(cookies[0]),
    cookies,
  );
  const cookie = cookies.map((value) => value.split(";")[0]).join("; ");
  const inside = await page("/dashboard", visitor("198.51.100.2", { cookie }));
  check(
    "the dashboard knows who is logged in",
    inside.status === 200 && (await inside.text()).includes(email),
    inside.status,
  );

  const db = await mysql.createConnection({
    host: tidb.TIDB_HOST,
    port: Number(tidb.TIDB_PORT ?? 4000),
    user: tidb.TIDB_USER,
    password: tidb.TIDB_PASSWORD ?? "",
    database: tidb.TIDB_DATABASE,
  });
  const [sessions] = await db.query(
    "SELECT s.* FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE u.email = ?",
    [email],
  );
  check(
    "the backend sees the visitor's own address",
    JSON.stringify(sessions).includes("198.51.100.2"),
    JSON.stringify(sessions),
  );
  await db.end();

  const other = await post("/api/auth/sign-in/email", { email, password }, "198.51.100.3", {
    origin: "https://bad.example",
  });
  check("another site cannot log in for a visitor", other.status === 403, other.status);
  const fake = await post("/api/auth/sign-out", {}, "198.51.100.3", {
    "x-backend-key": "wrong",
    "x-visitor-ip": "1.1.1.1",
  });
  check("a visitor cannot fake the inside headers", fake.status === 200, fake.status);

  const id = /["'`]([a-f0-9]{64})["'`]/.exec(
    readdirSync(`${frontBuild}/public/assets`)
      .filter((name) => name.endsWith(".js"))
      .map((name) => readFileSync(join(`${frontBuild}/public/assets`, name), "utf8"))
      .join("\n"),
  )?.[1];
  const from = (site) =>
    page(
      `/_serverFn/${id}`,
      visitor("198.51.100.3", { "sec-fetch-site": site, "x-tsr-serverfn": "true" }),
    );
  check("another site cannot call the backend", (await from("cross-site")).status === 403);
  check("our own pages can call the backend", (await from("same-origin")).status < 500);

  const many = async (ip, count) => {
    const answers = [];
    for (let i = 0; i < count; i += 1) {
      const answer = await post(
        "/api/auth/sign-up/email",
        { name: "N", email: `n${i}-${ip}-${run}@example.com`, password },
        ip,
      );
      answers.push(answer.status);
    }
    return answers;
  };
  // Both kinds of check can run on one database, so each has addresses of its own.
  const range = onCloudflare ? "192.0.2" : "203.0.113";
  const block = Math.floor(Math.random() * 200) + 20;
  const first = await many(`${range}.${block}`, 301);
  check(
    "301 sign-ups from one address reach the limit",
    first.at(-1) === 429 && first[299] === 200,
    first,
  );
  check("another address can still sign up", (await many(`${range}.${block + 1}`, 1))[0] === 200);

  const big = await fetch(`${FRONT}/api/auth/sign-out`, {
    method: "POST",
    body: new Uint8Array(13 * 1024 * 1024),
  });
  check("an oversized upload is refused", big.status === 413, big.status);

  backend.kill("SIGKILL");
  await new Promise((done) => backend.once("exit", done));
  check("with the backend down, data calls say so", (await page("/api/health")).status === 503);
  check(
    "with the backend down, pictures still open",
    (await page("/iqmath-logo.png")).status === 200,
  );
} finally {
  backend.kill("SIGKILL");
  // wrangler starts helpers of its own, so its whole group has to stop.
  if (onCloudflare) process.kill(-frontend.pid, "SIGKILL");
  else frontend.kill("SIGKILL");
}

if (failed) console.log(messages.join("").slice(-4000));
console.log(failed ? `${failed} checks failed` : "The two servers work as one site.");
process.exit(failed ? 1 : 0);
