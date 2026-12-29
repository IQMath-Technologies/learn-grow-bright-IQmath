import { createFileRoute, redirect } from "@tanstack/react-router";

/** Kept for old links. */
export const Route = createFileRoute("/help")({
  beforeLoad: () => {
    throw redirect({ to: "/faqs" });
  },
});
