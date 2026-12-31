import type { ReactNode } from "react";

/** The heading that opens every section of the site. */
export function SectionHeading({ title, subtitle, action }: { title: ReactNode; subtitle?: string | undefined; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-balance text-navy lg:text-3xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-pretty text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
