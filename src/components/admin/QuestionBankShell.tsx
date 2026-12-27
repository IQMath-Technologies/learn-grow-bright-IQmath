import type { ReactNode } from "react";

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
  return (
    <AdminShell title={title}>
      <nav className="mb-4 flex flex-wrap gap-2">
        {links.map((link) => (
          <AppLink
            key={link.href}
            href={link.href}
            className="inline-flex min-h-11 items-center rounded-full border border-border px-3 py-2 text-sm hover:bg-accent"
          >
            {link.label}
          </AppLink>
        ))}
      </nav>
      {children}
    </AdminShell>
  );
}
