import { createFileRoute, redirect } from "@tanstack/react-router";

/** Kept for old links. */
export const Route = createFileRoute("/support")({
  beforeLoad: () => {
    throw redirect({ to: "/contact" });
  },
});
