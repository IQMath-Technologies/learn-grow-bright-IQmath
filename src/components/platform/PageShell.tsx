import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { cn } from "@/lib/utils";

/** The frame of every signed-in page: a title and its actions. The menu beside it comes from `SiteFrame`. */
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
  return (
    <div className="container-page py-5 lg:py-8">
      {back ? (
        <AppLink href={back.href} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          ← {back.label}
        </AppLink>
      ) : null}
      <div className={cn("flex flex-wrap items-start justify-between gap-3", back && "mt-1")}>
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold text-balance text-navy sm:text-3xl">{title}</h1>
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
