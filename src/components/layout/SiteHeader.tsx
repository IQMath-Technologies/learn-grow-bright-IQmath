import { Link, useRouterState } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { loginPath, withSearch } from "@/lib/auth-path";
import { useSession } from "@/lib/session";
import { siteConfig } from "@/lib/site-config";
import { areas } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const links = [
  { href: "/competitions", label: "Competitions" },
  { href: "/host", label: "Host a competition" },
  ...(siteConfig.showLearningSections ? areas.filter((area) => area.id !== "compete").map((area) => ({ href: area.href, label: area.title })) : []),
];

const accountLinks = [
  { href: "/dashboard", label: "My entries" },
  { href: "/organise", label: "Organise" },
  { href: "/dashboard/profile", label: "Profile" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { ready, user, logout } = useSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const here = useRouterState({ select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? "") });
  const loginHref = loginPath(here === "/" ? "" : here);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-card pt-[env(safe-area-inset-top)]">
      <div className="container-page flex h-16 items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[min(20rem,100%)] overflow-y-auto pt-[env(safe-area-inset-top)]" aria-describedby={undefined}>
            <SheetTitle className="px-4 pt-4 text-navy">Menu</SheetTitle>
            <nav aria-label="Mobile" className="flex flex-col px-2 pb-6">
              {[...links, ...(user ? accountLinks : []), { href: "/contact", label: "Contact" }].map((link) => (
                <AppLink key={link.href} href={link.href} className="flex min-h-12 items-center px-3 font-medium" onClick={close}>
                  {link.label}
                </AppLink>
              ))}
              {ready && user ? (
                <button
                  type="button"
                  className="flex min-h-12 items-center px-3 text-left font-medium"
                  onClick={() => {
                    close();
                    void logout();
                  }}
                >
                  Log out
                </button>
              ) : null}
              {ready && !user ? (
                <>
                  <AppLink href={loginHref} className="flex min-h-12 items-center px-3 font-medium" onClick={close}>
                    Log in
                  </AppLink>
                  <AppLink href="/signup" className="flex min-h-12 items-center px-3 font-medium" onClick={close}>
                    Sign up
                  </AppLink>
                </>
              ) : null}
            </nav>
          </SheetContent>
        </Sheet>

        <Link to="/" className="flex shrink-0 items-center" aria-label={`${siteConfig.legalName} home`}>
          <BrandLogo className="h-9 w-auto" />
        </Link>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <AppLink
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-navy",
                pathname.startsWith(link.href) ? "text-primary" : "text-foreground/80",
              )}
            >
              {link.label}
            </AppLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {!ready ? <span className="inline-block h-9 w-24" aria-hidden="true" /> : null}
          {ready && user ? (
            <>
              <Button asChild>
                <AppLink href="/dashboard">My account</AppLink>
              </Button>
              <Button type="button" variant="outline" className="hidden lg:inline-flex" onClick={() => void logout()}>
                Log out
              </Button>
            </>
          ) : null}
          {ready && !user ? (
            <>
              <Button asChild variant="ghost">
                <AppLink href={loginHref}>Log in</AppLink>
              </Button>
              <Button asChild className="hidden sm:inline-flex">
                <AppLink href="/signup">Sign up</AppLink>
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
