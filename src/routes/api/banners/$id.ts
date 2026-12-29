import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/banners/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { getDb } = await import("@/server/db");
        const { findBanner } = await import("@/server/platform/banners");
        const { readObject } = await import("@/server/platform/storage");
        const file = await findBanner(await getDb(), params.id);
        const body = file ? await readObject(file.storageKey) : null;
        if (!file || !body) return new Response("Not found", { status: 404 });
        return new Response(body, {
          headers: {
            "content-type": file.contentType,
            // A new banner gets a new address. An hour keeps a taken-down one from lingering.
            "cache-control": "public, max-age=3600",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
