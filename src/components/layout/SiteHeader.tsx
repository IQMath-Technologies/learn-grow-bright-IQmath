import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Home, Menu, Search } from "lucide-react";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { BrandLogo } from "@/components/common/BrandLogo";
import { AccountLinks, MenuLinks, useActiveLink } from "@/components/layout/MenuLinks";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { loginPath, withSearch } from "@/lib/auth-path";
import { useSession } from "@/lib/session";
import { siteConfig } from "@/lib/site-config";
import { menuHref, siteMenu } from "@/lib/site-data";
import { cn } from "@/lib/utils";

/** The bar on top of every page. Beside the side menu it shows where you are; without it, the logo. */
export function SiteHeader({ sideMenu }: { sideMenu: boolean }) {
  const { ready, user, logout } = useSession();
  const here = useRouterState({ select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? "") });
  const loginHref = loginPath(here === "/" ? "" : here);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-5 lg:grid lg:grid-cols-[1fr_minmax(0,26rem)_1fr] lg:gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <PhoneMenu loginHref={loginHref} />
          <AppLink href="/" className={cn("shrink-0", sideMenu && "lg:hidden")} aria-label={`${siteConfig.legalName} home`}>
            <BrandLogo className="h-9 w-auto" />
          </AppLink>
          {sideMenu ? <Breadcrumb /> : null}
        </div>

        {sideMenu ? <HeaderSearch /> : <span className="hidden lg:block" />}

        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" className="lg:hidden">
            <AppLink href="/search" aria-label="Search">
              <Search />
            </AppLink>
          </Button>
          <Button asChild variant="outline" className="hidden rounded-full lg:inline-flex">
            <AppLink href="/host">For organisers</AppLink>
          </Button>
          {!ready ? <span className="inline-block h-9 w-20" aria-hidden="true" /> : null}
          {ready && !user ? (
            <Button asChild className="rounded-full px-5">
              <AppLink href={loginHref}>Log in</AppLink>
            </Button>
          ) : null}
          {ready && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Your account"
                className="inline-flex size-10 items-center justify-center rounded-full bg-navy text-base font-bold text-navy-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden"
              >
                {(user.name.trim()[0] ?? "?").toUpperCase()}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild className="min-h-10">
                  <AppLink href="/dashboard">Overview</AppLink>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <AppLink href="/dashboard/profile">Profile</AppLink>
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-10" onSelect={() => void logout()}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function PhoneMenu({ loginHref }: { loginHref: string }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useSession();
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(20rem,100%)] overflow-y-auto bg-card pt-[env(safe-area-inset-top)]" aria-describedby={undefined}>
        <SheetTitle className="px-5 pt-4 text-navy">Menu</SheetTitle>
        <nav aria-label="Mobile" className="flex flex-col px-3 pb-6">
          <MenuLinks onNavigate={close} />
          <div className="mt-3 flex flex-col border-t border-border pt-2 text-sm">
            {user ? (
              <>
                <AccountLinks onNavigate={close} />
                <button
                  type="button"
                  className="min-h-11 px-2.5 text-left"
                  onClick={() => {
                    close();
                    void logout();
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              [
                { href: loginHref, label: "Log in" },
                { href: "/signup", label: "Sign up" },
                { href: "/contact", label: "Contact" },
              ].map((link) => (
                <AppLink key={link.label} href={link.href} className="flex min-h-11 items-center px-2.5 font-medium" onClick={close}>
                  {link.label}
                </AppLink>
              ))
            )}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function Breadcrumb() {
  const active = useActiveLink();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useSession();
  const group = siteMenu.find((entry) => (active ? entry.links.includes(active) : [entry.href, menuHref(entry.href, false)].includes(pathname)));
  const crumbs = [
    ...(group ? [{ name: group.title, href: menuHref(group.href, Boolean(user)) }] : []),
    ...(active && active.href !== "/" ? [{ name: active.name, href: menuHref(active.href, Boolean(user)) }] : []),
  ];
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm text-muted-foreground lg:flex">
      <AppLink href="/" aria-label="Home" className="rounded-md p-1 hover:text-primary">
        <Home className="size-4" aria-hidden="true" />
      </AppLink>
      {crumbs.map((crumb, index) => (
        <span key={crumb.name} className="flex min-w-0 items-center gap-1.5">
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <AppLink href={crumb.href} className={cn("truncate hover:text-primary", index === crumbs.length - 1 && "font-semibold text-navy")}>
            {crumb.name}
          </AppLink>
        </span>
      ))}
    </nav>
  );
}

/** Searches competitions while you are among them, and the courses, tests and articles elsewhere. */
function HeaderSearch() {
  const navigate = useNavigate();
  const inCompetitions = useRouterState({ select: (state) => state.location.pathname.startsWith("/competitions") });
  const query = useRouterState({ select: (state) => new URLSearchParams(state.location.searchStr ?? "").get("q") ?? "" });
  const label = inCompetitions ? "Search competitions" : "Search courses, tests and articles";
  return (
    <form
      key={query}
      role="search"
      className="relative hidden lg:block"
      onSubmit={(event) => {
        event.preventDefault();
        const typed = new FormData(event.currentTarget).get("q");
        const text = typeof typed === "string" ? typed.trim() : "";
        void navigate({ href: `${inCompetitions ? "/competitions" : "/search"}${text ? `?q=${encodeURIComponent(text)}` : ""}` });
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="search" name="q" defaultValue={query} maxLength={100} placeholder={label} aria-label={label} className="h-10 rounded-full bg-background pl-10 lg:h-10" />
    </form>
  );
}
