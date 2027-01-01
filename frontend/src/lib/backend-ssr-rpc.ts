import { createClientRpc } from "@tanstack/react-start/client-rpc";
import { getRequestHeaders, getResponseHeaders } from "@tanstack/react-start/server";

import { askForVisitor } from "@/lib/backend-link";

// `vite.config.ts` puts this in place of TanStack Start's own version in the frontend-only build.
// Start's version runs a server function inside this server. This one asks the backend to run it.

async function backendFetch(url: string, init?: RequestInit) {
  const answer = await askForVisitor(new Headers(getRequestHeaders()), url, init);
  // A renewed login has to reach the visitor's browser.
  const toBrowser = getResponseHeaders();
  for (const cookie of answer.headers.getSetCookie()) toBrowser.append("set-cookie", cookie);
  return answer;
}

export function createSsrRpc(functionId: string) {
  const call = createClientRpc(functionId);
  const ask = (options: Record<string, unknown>) => call({ ...options, fetch: backendFetch });
  return Object.assign(ask, call);
}
