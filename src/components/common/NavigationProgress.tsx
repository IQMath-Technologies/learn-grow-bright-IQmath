import { useRouterState } from "@tanstack/react-router";

/** A thin line at the top while the next page is on its way. It stays hidden for quick changes. */
export function NavigationProgress() {
  const moving = useRouterState({ select: (state) => state.status === "pending" });
  return moving ? (
    <div role="progressbar" aria-label="Loading the page" className="pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 overflow-hidden">
      <div className="navigation-progress h-full origin-left bg-primary" />
    </div>
  ) : null;
}
