import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { RequireAdmin } from "@/components/admin/RequireAdmin";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/lib/admin-session";
import { adminRoleLabel, canAccessAdminPath } from "@/lib/admin-types";
import { usePushPath } from "@/lib/nav";
import { redirectForHiddenPath } from "@/lib/site-config";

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
    (link) => admin && canAccessAdminPath(admin.role, link.href) && redirectForHiddenPath(link.href) === null,
  );

  return (
    <RequireAdmin pathname={pathname}>
      <div className="container-page grid gap-4 py-3 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <aside className="h-fit min-w-0 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-3 lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-y-auto">
          <p className="font-semibold text-navy">{admin?.name}</p>
          <p className="text-xs text-muted-foreground">{admin ? adminRoleLabel(admin.role) : "Admin"}</p>
          <nav className="chip-row mt-4 lg:flex-col lg:overflow-visible">
            {visibleLinks.map((link) => (
              <AppLink
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 shrink-0 items-center rounded-md px-3 py-2 text-sm hover:bg-accent lg:w-full"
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
        <section className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
          <div className="mt-4">{children}</div>
        </section>
      </div>
    </RequireAdmin>
  );
}
