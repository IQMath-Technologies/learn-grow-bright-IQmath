import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/compete/hackathons/$slug")({
  component: () => <Outlet />,
});
