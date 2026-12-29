import { createFileRoute } from "@tanstack/react-router";

/** Render asks this before it sends visitors to a new release, so it fails when the database does. */
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const { pingDb } = await import("@/server/db");
        try {
          await pingDb();
          return Response.json({ status: "ok" });
        } catch (error) {
          console.error(error);
          return Response.json({ status: "database unavailable" }, { status: 503 });
        }
      },
    },
  },
});
