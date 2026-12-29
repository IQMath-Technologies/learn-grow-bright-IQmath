import { createFileRoute, redirect } from "@tanstack/react-router";

/** Kept for old links. */
export const Route = createFileRoute("/profile")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/profile" });
  },
});
