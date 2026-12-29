import { createFileRoute } from "@tanstack/react-router";

/** Downloads a submission through the short-lived link that the pages hand out after checking access. */
export const Route = createFileRoute("/api/files/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { getDb } = await import("@/server/db");
        const { fileHeaders, fileLinkIsValid, findFile, readObject } = await import("@/server/platform/storage");
        const search = new URL(request.url).searchParams;
        if (!fileLinkIsValid(params.id, search.get("expires"), search.get("signature"))) {
          return new Response("This download link has expired. Go back, reload the page and try again.", { status: 403 });
        }
        const file = await findFile(await getDb(), params.id);
        const body = file ? await readObject(file.storageKey) : null;
        if (!file || !body) return new Response("Not found", { status: 404 });
        return new Response(body, { headers: fileHeaders(file) });
      },
    },
  },
});
