import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/practice/bank/attempt/$attemptId")({
  beforeLoad: () => {
    throw redirect({ to: "/practice" });
  },
});
