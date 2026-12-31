import { createFileRoute } from "@tanstack/react-router";

async function answer(request: Request) {
  const { getAuth } = await import("@/server/auth");
  const auth = await getAuth();
  return auth.handler(request);
}

/** Sign-up, login, email confirmation and password reset, all handled by Better Auth. */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => answer(request),
      POST: ({ request }) => answer(request),
    },
  },
});
