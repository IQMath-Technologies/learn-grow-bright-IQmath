import { useRouterState } from "@tanstack/react-router";
import { ClipboardList, Home, Megaphone, Trophy, UserRound } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const visitor = [
  { href: "/", label: "Home", icon: Home },
  { href: "/competitions", label: "Compete", icon: Trophy },
  { href: "/host", label: "Host", icon: Megaphone },
  { href: "/login", label: "Log in", icon: UserRound },
];

const member = [
  { href: "/competitions", label: "Compete", icon: Trophy },
  { href: "/dashboard", label: "My entries", icon: ClipboardList },
  { href: "/organise", label: "Organise", icon: Megaphone },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export function MobileBottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useSession();
  const items = user ? member : visitor;
  // The longest match wins, so Profile does not also light up My entries.
  const active = items
    .filter((item) => (item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .toSorted((left, right) => right.href.length - left.href.length)[0]?.href;

  return (
    <nav aria-label="Mobile primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-4">
        {items.map((item) => (
          <li key={item.href}>
            <AppLink
              href={item.href}
              aria-current={active === item.href ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-xs font-medium",
                active === item.href ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" />
              {item.label}
            </AppLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
