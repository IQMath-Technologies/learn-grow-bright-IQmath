import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  redirect,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useLocation } from "@tanstack/react-router";

import { AppProviders } from "../components/app/AppProviders";
import { MobileBottomNav } from "../components/layout/MobileBottomNav";
import { SiteFrame } from "../components/layout/SideMenu";
import { SiteHeader } from "../components/layout/SiteHeader";
import { SiteFooter } from "../components/layout/SiteFooter";
import { RecommendPopup } from "../components/student/RecommendPopup";
import { Button } from "../components/ui/button";
import { Toaster } from "../components/ui/sonner";

import { redirectForHiddenPath, siteConfig } from "../lib/site-config";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">Page not found</h1>
        <p className="mt-3 text-pretty text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild size="xl">
            <Link to="/">Go home</Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link to="/competitions">See competitions</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-[70dvh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">This page didn't load</h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            size="xl"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button asChild size="xl" variant="outline">
            <a href="/">Go home</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: ({ location }) => {
    const href = redirectForHiddenPath(location.pathname);
    if (href) throw redirect({ href });
  },
  head: () => ({
    // Each content route, including /, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#FFFFFF" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: siteConfig.name },
      { name: "mobile-web-app-capable", content: "yes" },
      { title: siteConfig.legalName },
      {
        name: "description",
        content: siteConfig.tagline,
      },
      { name: "author", content: siteConfig.legalName },
      { property: "og:title", content: siteConfig.legalName },
      {
        property: "og:description",
        content: siteConfig.tagline,
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: siteConfig.legalName },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const signInPages = new Set(["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email", "/onboarding"]);

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useLocation({ select: (location) => location.pathname });
  const adminRoute = pathname.startsWith("/admin");
  const playerRoute = pathname.startsWith("/learn/courses/") && pathname.endsWith("/learn");
  const assessmentRoute =
    /^\/practice\/(skills|hiring)\/[^/]+\/play$/.test(pathname) ||
    /^\/practice\/hiring\/[^/]+\/tests\/[^/]+$/.test(pathname) ||
    /^\/practice\/tests\/[^/]+\/attempt$/.test(pathname) ||
    /^\/practice\/bank\/attempt\/[^/]+$/.test(pathname) ||
    /^\/dashboard\/catalog\/practice\/bank\/attempt\/[^/]+$/.test(pathname);
  const focusedRoute = playerRoute || assessmentRoute;
  const bare = adminRoute || focusedRoute;
  const sideMenu = !bare && !signInPages.has(pathname);

  return (
    <QueryClientProvider client={queryClient}>
      <AppProviders>
        {/* reducedMotion="user" turns off movement for visitors who ask for less motion. */}
        <MotionConfig reducedMotion="user">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <div className="flex min-h-dvh flex-col">
            <SiteFrame
              sideMenu={sideMenu}
              header={adminRoute || assessmentRoute ? null : <SiteHeader sideMenu={sideMenu} />}
              footer={bare ? null : <SiteFooter />}
            >
              <AnimatePresence initial={false}>
                <motion.main
                  id="main"
                  key={pathname}
                  className={`min-w-0 flex-1 ${bare ? "" : "pb-6 lg:pb-10"}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.12, ease: "easeOut" }}
                >
                  {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                  <Outlet />
                </motion.main>
              </AnimatePresence>
            </SiteFrame>
            {bare ? null : <MobileBottomNav />}
            {!bare && siteConfig.showRecommendations? <RecommendPopup /> : null}
            <Toaster />
          </div>
        </MotionConfig>
      </AppProviders>
    </QueryClientProvider>
  );
}
