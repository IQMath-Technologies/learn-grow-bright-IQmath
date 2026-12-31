import { useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, Megaphone, Search } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SampleLabel } from "@/components/common/SampleLabel";
import { myEntries, overview } from "@/components/layout/menu";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { loginPath, withSearch } from "@/lib/auth-path";
import { useSession } from "@/lib/session";
import { siteConfig } from "@/lib/site-config";
import { accountMenu, type SiteMenuLink } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const accountLinks: SiteMenuLink[] = [overview, myEntries, { name: "Organise", href: "/organise", icon: Megaphone }, ...accountMenu];

/** These pages are about logging in already, so the bar does not offer it again. */
const accountPages = ["/login", "/signup", "/forgot-password", "/reset-password"];

/** The bar on top of every page. The menu and the page title already say where you are, so search leads here. */
export function SiteHeader({ sideMenu }: { sideMenu: boolean }) {
  const { ready, user, logout } = useSession();
  const here = useRouterState({ select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? "") });
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const loginHref = loginPath(here === "/" ? "" : here);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-5 lg:grid lg:grid-cols-[1fr_minmax(0,36rem)_1fr] lg:gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <AppLink href="/" className={cn("shrink-0", sideMenu && "lg:hidden")} aria-label={`${siteConfig.legalName} home`}>
            <BrandLogo className="h-9 w-auto" />
          </AppLink>
        </div>

        {sideMenu ? <HeaderSearch /> : <span className="hidden lg:block" />}

        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" className="size-11 lg:hidden">
            <AppLink href="/search" aria-label="Search">
              <Search />
            </AppLink>
          </Button>
          {!ready ? <span className="inline-block h-9 w-20" aria-hidden="true" /> : null}
          {ready && !user && !accountPages.includes(pathname) ? (
            <Button asChild className="rounded-full px-5">
              <AppLink href={loginHref}>Log in</AppLink>
            </Button>
          ) : null}
          {ready && user ? <AccountMenu name={user.name} onLogout={() => void logout()} /> : null}
        </div>
      </div>
    </header>
  );
}

/** Everything that belongs to the person rather than to a section of the site. */
function AccountMenu({ name, onLogout }: { name: string; onLogout: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Your account"
        className="inline-flex size-11 items-center justify-center rounded-full bg-navy text-base font-bold text-navy-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden lg:size-10"
      >
        {(name.trim()[0] ?? "?").toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {accountLinks.map((link) => (
          <DropdownMenuItem key={link.href} asChild className="min-h-11 lg:min-h-10">
            <AppLink href={link.href}>
              <link.icon className="text-muted-foreground" aria-hidden="true" />
              <span className="flex-1">{link.name}</span>
              {link.sample ? <SampleLabel quiet /> : null}
            </AppLink>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-11 lg:min-h-10" onSelect={onLogout}>
          <LogOut className="text-muted-foreground" aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Searches the whole site, or only the competitions while you are among them. */
function HeaderSearch() {
  const navigate = useNavigate();
  const inCompetitions = useRouterState({ select: (state) => state.location.pathname.startsWith("/competitions") });
  const query = useRouterState({ select: (state) => new URLSearchParams(state.location.searchStr ?? "").get("q") ?? "" });
  const label = inCompetitions ? "Search competitions" : "Search competitions, courses, tests and articles";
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
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="search" name="q" defaultValue={query} maxLength={100} placeholder={label} aria-label={label} className="h-11 rounded-full border-transparent bg-secondary pl-11 shadow-none lg:h-11" />
    </form>
  );
}
