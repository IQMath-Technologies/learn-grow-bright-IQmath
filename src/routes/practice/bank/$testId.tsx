import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/practice/bank/$testId")({
  beforeLoad: () => {
    throw redirect({ to: "/practice" });
  },
});
