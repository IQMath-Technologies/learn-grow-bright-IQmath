import { AppLink } from "@/components/common/AppLink";
import { home, menuGroups, useActiveArea, useActiveLink } from "@/components/layout/menu";
import { useSession } from "@/lib/session";
import { menuHref } from "@/lib/site-data";
import { cn } from "@/lib/utils";

/** The phone's only menu: Home and the four areas. Each area's page lists everything in it. */
export function MobileBottomNav() {
  const { user } = useSession();
  const active = useActiveLink();
  const area = useActiveArea();
  const items = [
    { href: home.href, label: home.name, icon: home.icon, active: active === home },
    ...menuGroups.map((group) => ({
      href: menuHref(group.href, Boolean(user)),
      label: group.title,
      icon: group.icon,
      active: area === group.area,
    })),
  ];

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.href}>
            <AppLink
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] tracking-tight min-[380px]:text-xs min-[380px]:tracking-normal",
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
