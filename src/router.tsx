import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { PageError } from "./components/common/PageError";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Inside the page, so the menus stay. The root has its own for when those fail too.
    defaultErrorComponent: PageError,
    defaultPreload: "intent",
    defaultPreloadDelay: 0,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set when someone lands on their entry straight after registering, so the page can say it worked. */
    justRegistered?: boolean;
    /** Set when an organiser has just sent a listing for review. */
    justSentForReview?: boolean;
  }
}
