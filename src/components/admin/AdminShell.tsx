import { useEffect, useRef, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { RequireAdmin } from "@/components/admin/RequireAdmin";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/lib/admin-session";
import { adminRoleLabel, canAccessAdminPath } from "@/lib/admin-types";
import { usePushPath } from "@/lib/nav";

const links = [
  { href: "/admin", label: "Home" },
  { href: "/admin/review", label: "Review" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/accounts", label: "Accounts" },
  { href: "/admin/contact-messages", label: "Contact messages" },
  { href: "/admin/emails", label: "Emails not delivered" },
  { href: "/admin/courses", label: "My Courses" },
  { href: "/admin/create-course", label: "Create Course" },
  { href: "/admin/catalog", label: "Catalog" },
  { href: "/admin/question-bank", label: "Question bank" },
  { href: "/admin/code-arena", label: "Code Arena" },
  { href: "/admin/add-admits", label: "Add Admits" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/assignments", label: "Verification" },
  { href: "/admin/promo-codes", label: "Promo codes" },
  { href: "/admin/users", label: "Staff" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/inbox", label: "Registration" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  const { admin, logout } = useAdminSession();
  const pushPath = usePushPath();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const visibleLinks = links.filter(
    (link) => admin && canAccessAdminPath(admin.role, link.href),
  );

  // The longest match, so a page inside a section marks that section and "Home" marks only itself.
  const current = visibleLinks
    .filter((link) => pathname === link.href || (link.href !== "/admin" && pathname.startsWith(`${link.href}/`)))
    .toSorted((a, b) => b.href.length - a.href.length)[0]?.href;
  const menu = useRef<HTMLElement>(null);

  // On a phone the menu is one row that scrolls sideways: bring the current page into sight.
  useEffect(() => {
    const row = menu.current;
    const link = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && link) row.scrollLeft = link.offsetLeft - row.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  return (
    <RequireAdmin pathname={pathname}>
      <div className="container-page grid gap-6 py-4 lg:gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <aside className="h-fit min-w-0 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
          <p className="font-semibold text-navy">{admin?.name}</p>
          <p className="text-sm text-muted-foreground">{admin ? adminRoleLabel(admin.role) : "Admin"}</p>
          <nav ref={menu} aria-label="Staff" className="chip-row mt-4 lg:flex-col lg:overflow-visible">
            {visibleLinks.map((link) => (
              <AppLink
                key={link.href}
                href={link.href}
                aria-current={link.href === current ? "page" : undefined}
                className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 py-2 text-sm hover:bg-accent aria-[current]:bg-secondary aria-[current]:font-semibold lg:w-full"
              >
                {link.label}
              </AppLink>
            ))}
          </nav>
          <Button
            type="button"
            variant="outline"
            className="mt-4 w-full"
            onClick={() => {
              void logout().then(() => {
                pushPath("/admin/login");
              });
            }}
          >
            Log out
          </Button>
        </aside>
        <section className="min-w-0 lg:py-4">
          <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </RequireAdmin>
  );
}
