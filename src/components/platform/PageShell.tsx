import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { cn } from "@/lib/utils";

const accountTabs = [
  { href: "/dashboard", label: "My entries", under: ["/dashboard/entries"] },
  { href: "/organise", label: "Organise", under: ["/organise"] },
  { href: "/dashboard/profile", label: "Profile", under: ["/dashboard/profile"] },
];

/** The frame of every signed-in page: the three areas of an account, then a title and its actions. */
export function AccountPage({
  title,
  intro,
  actions,
  back,
  children,
}: {
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname.replace(/\/$/, "") });
  return (
    <div className="container-page py-4 lg:py-8">
      <nav aria-label="Account" className="flex gap-1 border-b border-border">
        {accountTabs.map((tab) => {
          const active = pathname === tab.href || tab.under.some((base) => pathname === base || pathname.startsWith(`${base}/`));
          return (
            <AppLink
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold",
                active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-navy",
              )}
            >
              {tab.label}
            </AppLink>
          );
        })}
      </nav>
      {back ? (
        <AppLink href={back.href} className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary">
          ← {back.label}
        </AppLink>
      ) : null}
      <div className={cn("flex flex-wrap items-start justify-between gap-3", back ? "mt-1" : "mt-6")}>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-balance text-navy sm:text-3xl">{title}</h1>
          {intro ? <div className="mt-1 max-w-2xl text-muted-foreground">{intro}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-4 sm:p-6", className)}>
      {title ? <h2 className="mb-4 text-lg font-bold text-navy">{title}</h2> : null}
      {children}
    </section>
  );
}
