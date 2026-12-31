import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { AppLink } from "@/components/common/AppLink";

const links = [
  { href: "/admin/question-bank", label: "Overview" },
  { href: "/admin/question-bank/modules", label: "Modules" },
  { href: "/admin/question-bank/sections", label: "Sections" },
  { href: "/admin/question-bank/tests", label: "Tests" },
  { href: "/admin/question-bank/results", label: "Results" },
];

export function QuestionBankShell({ title, children }: { title: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isOpen = (href: string) =>
    pathname === href || (href !== "/admin/question-bank" && pathname.startsWith(`${href}/`));
  return (
    <AdminShell title={title}>
      <nav aria-label="Question bank" className="mb-4 flex flex-wrap gap-2">
        {links.map((link) => (
          <AppLink
            key={link.href}
            href={link.href}
            aria-current={isOpen(link.href) ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-border px-4 py-2 text-sm hover:bg-accent aria-[current]:border-navy aria-[current]:bg-navy aria-[current]:text-navy-foreground"
          >
            {link.label}
          </AppLink>
        ))}
      </nav>
      {children}
    </AdminShell>
  );
}
