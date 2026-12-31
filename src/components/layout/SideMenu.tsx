import { useRouterState } from "@tanstack/react-router";
import { ChevronsLeft, ChevronsRight, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SampleLabel } from "@/components/common/SampleLabel";
import { FoldedMenu } from "@/components/layout/FoldedMenu";
import { MenuLinks } from "@/components/layout/MenuLinks";
import { useSession } from "@/lib/session";
import { isSamplePath, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

/** A competition's own page needs the width, so the menu starts folded there. */
const wideDetail = /^\/competitions\/[^/]+/;

/** The site's frame: the menu in one rounded panel and the page, with its top bar, in the other. */
export function SiteFrame({
  sideMenu,
  header,
  footer,
  children,
}: {
  sideMenu: boolean;
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  if (!sideMenu) {
    return (
      <>
        {header}
        {children}
        {footer}
      </>
    );
  }
  return (
    <div className="flex flex-1 items-stretch [--top-bar:4rem] lg:gap-2 lg:bg-primary-soft lg:p-2">
      <SideMenu />
      <div className="flex min-w-0 flex-1 flex-col bg-card lg:overflow-clip lg:rounded-2xl">
        {header}
        <SampleNotice />
        {children}
        {footer}
      </div>
    </div>
  );
}

/** Says on the page itself, not only in the menu, that the page is not finished. */
function SampleNotice() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Search also finds real competitions, so there the label stands with the sample results only.
  if (!siteConfig.sampleLabel || pathname === "/search" || !isSamplePath(pathname)) return null;
  return (
    <div className="container-page py-3">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <SampleLabel />
        We are still building this section. What you see here is sample content.
      </p>
    </div>
  );
}

function SideMenu() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useSession();
  const [choice, setChoice] = useState<boolean | null>(null);
  const folded = choice ?? wideDetail.test(pathname);
  const hosting = /^\/(host|organise)(\/|$)/.test(pathname);
  const Arrow = folded ? ChevronsRight : ChevronsLeft;

  return (
    <aside className={cn("hidden shrink-0 lg:block", folded ? "w-22" : "w-66")}>
      <div className="sticky top-2 flex h-[calc(100dvh-1rem)] flex-col rounded-2xl bg-card">
        <div
          className={cn(
            "flex h-16 shrink-0 items-center",
            folded ? "justify-center" : "justify-between pr-2 pl-4",
          )}
        >
          {folded ? null : (
            <AppLink href="/" aria-label={`${siteConfig.legalName} home`}>
              <BrandLogo className="h-9 w-auto" />
            </AppLink>
          )}
          <button
            type="button"
            aria-label={folded ? "Open the menu" : "Fold the menu"}
            aria-expanded={!folded}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            onClick={() => setChoice(!folded)}
          >
            <Arrow className="size-4.5" aria-hidden="true" />
          </button>
        </div>
        {folded ? (
          <nav
            aria-label="Sections"
            className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 [scrollbar-width:thin]"
          >
            <FoldedMenu hosting={hosting} />
          </nav>
        ) : (
          <>
            <div className="shrink-0 px-3 pb-3">
              <AppLink
                href={user ? "/organise" : "/host"}
                aria-current={hosting ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center justify-center gap-2 rounded-full border border-primary text-sm font-semibold text-primary hover:bg-primary-soft",
                  hosting && "bg-primary-soft",
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
                Host a competition
              </AppLink>
            </div>
            <nav
              aria-label="Sections"
              className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin]"
            >
              <MenuLinks />
              {user ? null : (
                <div className="mt-4 rounded-xl bg-primary-soft p-3 text-sm">
                  <p className="font-semibold text-navy">One account for everything</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Fill in your profile once and enter in a few clicks.
                  </p>
                  <AppLink
                    href="/signup"
                    className="mt-1.5 inline-block font-semibold text-primary hover:underline"
                  >
                    Create an account
                  </AppLink>
                </div>
              )}
            </nav>
          </>
        )}
      </div>
    </aside>
  );
}
