import type { ReactNode } from "react";

/** A heading with the coloured bar on its left that opens every section of the site. */
export function SectionHeading({ title, subtitle, action }: { title: ReactNode; subtitle?: string | undefined; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 border-l-4 border-primary pl-3">
        <h2 className="flex flex-wrap items-center gap-2 text-xl leading-tight font-bold text-navy lg:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground lg:text-base">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
