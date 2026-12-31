import type { ReactNode } from "react";

import { BackLink } from "@/components/common/BackLink";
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
    <div className={cn("container-page pb-12", back ? "pt-2 lg:pt-4" : "pt-6 lg:pt-8")}>
      {back ? <BackLink {...back} /> : null}
      <div className={cn("flex flex-wrap items-start justify-between gap-4", back && "mt-2")}>
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-balance wrap-anywhere text-navy lg:text-4xl">{title}</h1>
          {intro ? <div className="mt-2 max-w-[36rem] text-pretty text-muted-foreground">{intro}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6 lg:mt-8">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 lg:p-6", className)}>
      {title ? <h2 className="mb-4 text-xl font-semibold text-navy">{title}</h2> : null}
      {children}
    </section>
  );
}
