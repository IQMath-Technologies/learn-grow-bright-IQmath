import { useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { RequireAdmin } from "@/components/admin/RequireAdmin";
import { useAdminSession } from "@/lib/admin-session";
import { adminRoleLabel, canAccessAdminPath } from "@/lib/admin-types";
import { usePushPath } from "@/lib/nav";
import { cn } from "@/lib/utils";

const groups = [
  { title: null, links: [{ href: "/admin", label: "Home" }] },
  {
    title: "Competitions",
    links: [
      { href: "/admin/review", label: "Review" },
      { href: "/admin/competitions", label: "Competitions" },
      { href: "/admin/inbox", label: "Registration" },
    ],
  },
  {
    title: "People",
    links: [
      { href: "/admin/accounts", label: "Accounts" },
      { href: "/admin/students", label: "Students" },
      { href: "/admin/add-admits", label: "Add admits" },
      { href: "/admin/users", label: "Staff" },
    ],
  },
  {
    title: "Messages",
    links: [
      { href: "/admin/contact-messages", label: "Contact messages" },
      { href: "/admin/messages", label: "Messages" },
      { href: "/admin/emails", label: "Emails not delivered" },
    ],
  },
  {
    title: "Learning",
    links: [
      { href: "/admin/courses", label: "My courses" },
      { href: "/admin/create-course", label: "Create course" },
      { href: "/admin/catalog", label: "Catalog" },
      { href: "/admin/question-bank", label: "Question bank" },
      { href: "/admin/code-arena", label: "Code arena" },
      { href: "/admin/assignments", label: "Verification" },
    ],
  },
  {
    title: "Site",
    links: [
      { href: "/admin/promo-codes", label: "Promo codes" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
];

export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  const { admin, logout } = useAdminSession();
  const pushPath = usePushPath();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const visibleGroups = groups
    .map((group) => ({ ...group, links: group.links.filter((link) => admin && canAccessAdminPath(admin.role, link.href)) }))
    .filter((group) => group.links.length > 0);

  // The longest match, so a page inside a section marks that section and "Home" marks only itself.
  const current = visibleGroups
    .flatMap((group) => group.links)
    .filter((link) => pathname === link.href || (link.href !== "/admin" && pathname.startsWith(`${link.href}/`)))
    .toSorted((a, b) => b.href.length - a.href.length)[0];
  const role = admin ? adminRoleLabel(admin.role) : "Admin";

  return (
    <RequireAdmin pathname={pathname}>
      <div className="container-page grid gap-6 py-4 lg:gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <aside className="h-fit min-w-0 rounded-2xl border border-border bg-card p-4 max-lg:py-1.5 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="staff-menu"
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-1 text-left font-semibold text-navy lg:hidden"
            onClick={() => setOpen(!open)}
          >
            <span>{current?.label ?? "Staff menu"}</span>
            <span className="flex items-center gap-1.5 text-sm font-normal text-muted-foreground">
              All pages
              <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
            </span>
          </button>
          <div id="staff-menu" className={cn("max-lg:mt-2 max-lg:pb-3 lg:block", open ? "block" : "hidden")}>
            <div className="px-3">
              <p className="font-semibold text-navy">{admin?.name}</p>
              {admin?.name === role ? null : <p className="text-sm text-muted-foreground">{role}</p>}
            </div>
            <nav aria-label="Staff" className="mt-3 space-y-4 lg:mt-1 lg:space-y-2">
              {visibleGroups.map((group) => (
                <div key={group.title ?? "home"}>
                  {group.title ? <p className="px-3 pb-1 text-xs lg:pb-0.5 font-medium text-muted-foreground">{group.title}</p> : null}
                  <ul className="max-lg:grid max-lg:grid-cols-2">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <AppLink
                          href={link.href}
                          aria-current={link === current ? "page" : undefined}
                          className="flex min-h-11 items-center rounded-xl px-3 py-1.5 text-sm hover:bg-accent aria-[current]:bg-secondary aria-[current]:font-semibold lg:min-h-8 lg:py-1"
                          onClick={() => setOpen(false)}
                        >
                          {link.label}
                        </AppLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <button
              type="button"
              className="mt-3 flex min-h-11 w-full cursor-pointer items-center border-t border-border px-3 pt-2 text-left text-sm text-muted-foreground hover:text-navy"
              onClick={() => {
                void logout().then(() => {
                  pushPath("/admin/login");
                });
              }}
            >
              Log out
            </button>
          </div>
        </aside>
        <section className="min-w-0 lg:py-4">
          <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </RequireAdmin>
  );
}
