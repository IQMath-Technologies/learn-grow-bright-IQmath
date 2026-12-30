import { useRouterState } from "@tanstack/react-router";
import { Home, LayoutDashboard } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { useSession } from "@/lib/session";
import { publicMenu, siteMenu } from "@/lib/site-data";
import { cn } from "@/lib/utils";

/** Home and the four areas. Everything else is one tap away in the header menu. */
export function MobileBottomNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useSession();
  const first = user ? { href: "/dashboard", label: "Overview", icon: LayoutDashboard } : { href: "/", label: "Home", icon: Home };
  const items = [
    { ...first, active: pathname === first.href },
    ...publicMenu.map((area) => {
      const signedIn = siteMenu.find((group) => group.area === area.area)?.href ?? area.href;
      return {
        href: user ? signedIn : area.href,
        label: area.title,
        icon: area.icon,
        active: pathname.startsWith(area.href) || pathname.startsWith(`/dashboard/catalog/${area.area}`),
      };
    }),
  ];

  return (
    <nav aria-label="Mobile primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.href}>
            <AppLink
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-xs",
                item.active ? "font-bold text-primary" : "font-medium text-muted-foreground",
              )}
            >
              <item.icon className="size-5" aria-hidden="true" />
              {item.label}
            </AppLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
