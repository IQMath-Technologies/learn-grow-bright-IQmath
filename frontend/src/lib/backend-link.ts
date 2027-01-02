// Used only when the site runs on two servers (see "Two servers" in README.md). The frontend server
// shows the pages and passes everything that needs data to the backend server, so visitors see one
// web address and one login.

/** True in the builds made by `npm run build:frontend` and `npm run build:cloudflare`. */
export const isFrontendServer =
  import.meta.env.MODE === "frontend" || import.meta.env.MODE === "cloudflare";

const MAX_BODY_BYTES = 12 * 1024 * 1024;
// A free backend on Render sleeps when nobody visits, and takes about a minute to wake up.
const TIMEOUT_MS = 90_000;

/** Headers that belong to one connection, or that only this server may set. */
const NOT_PASSED_ON = [
  // Cloudflare refuses or rewrites its own address headers. "x-visitor-ip" below carries the address.
  "cf-connecting-ip",
  "true-client-ip",
  "x-forwarded-for",
  "accept-encoding",
  "connection",
  "content-length",
  "expect",
  "host",
  "keep-alive",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "x-backend-key",
  "x-visitor-ip",
];

export function belongsToBackend(pathname: string) {
  return pathname.startsWith("/api/") || pathname.startsWith("/_serverFn/");
}

function setting(name: "BACKEND_URL" | "BACKEND_KEY") {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} on the frontend server.`);
  return value;
}

function backendAddress() {
  const value = setting("BACKEND_URL").replace(/\/+$/, "");
  // Render hands over "host:port" for a private service.
  return value.includes("://") ? value : `http://${value}`;
}

function visitorIp(headers: Headers) {
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("true-client-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    ""
  );
}

/** What the backend needs to know about the visitor, plus the key that proves it is asked by us. */
function passedOn(headers: Headers) {
  const sent = new Headers(headers);
  for (const name of NOT_PASSED_ON) sent.delete(name);
  sent.set("accept-encoding", "identity");
  sent.set("x-backend-key", setting("BACKEND_KEY"));
  sent.set("x-visitor-ip", visitorIp(headers));
  return sent;
}

/** Reads the whole body, and gives up as soon as it is larger than the site allows. */
async function readBody(request: Request) {
  if (!request.body) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return "too large";
    }
    parts.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    body.set(part, at);
    at += part.byteLength;
  }
  return body;
}

async function ask(path: string, init: RequestInit) {
  try {
    const answer = await fetch(backendAddress() + path, {
      ...init,
      redirect: "manual",
      signal: init.signal
        ? AbortSignal.any([init.signal, AbortSignal.timeout(TIMEOUT_MS)])
        : AbortSignal.timeout(TIMEOUT_MS),
    });
    const headers = new Headers(answer.headers);
    for (const name of ["connection", "keep-alive", "transfer-encoding"]) headers.delete(name);
    return new Response(answer.body, {
      status: answer.status,
      statusText: answer.statusText,
      headers,
    });
  } catch (error) {
    // A visitor who closes the page or clicks on is not a fault.
    if (!init.signal?.aborted) console.error("The backend server did not answer.", error);
    return new Response("The site is busy. Please try again in a minute.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "30" },
    });
  }
}

/** Passes a visitor's own request to the backend and hands back its answer. */
export async function passToBackend(request: Request) {
  const { pathname, search } = new URL(request.url);
  const tooLarge = new Response("That is too large to send. Files can be up to 10 MB.", {
    status: 413,
  });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return tooLarge;
  const body =
    request.method === "GET" || request.method === "HEAD" ? null : await readBody(request);
  if (body === "too large") return tooLarge;
  return ask(pathname + search, {
    method: request.method,
    headers: passedOn(request.headers),
    body,
    signal: request.signal,
  });
}

/** For data a page needs while this server builds it: asks the backend in the visitor's name. */
export function askForVisitor(visitor: Headers, path: string, init: RequestInit | undefined) {
  const headers = new Headers(init?.headers);
  for (const name of [
    "cookie",
    "user-agent",
    "accept-language",
    "cf-connecting-ip",
    "true-client-ip",
    "x-forwarded-for",
  ]) {
    const value = visitor.get(name);
    if (value) headers.set(name, value);
  }
  const sent = passedOn(headers);
  sent.set("sec-fetch-site", "same-origin");
  return ask(path, { ...init, headers: sent });
}
