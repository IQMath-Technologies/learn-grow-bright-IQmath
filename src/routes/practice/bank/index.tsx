import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/practice/bank/")({
  beforeLoad: () => {
    throw redirect({ to: "/practice" });
  },
});
