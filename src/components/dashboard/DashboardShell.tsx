import type { ReactNode } from "react";

import { RequireAuth } from "@/components/app/RequireAuth";

/** A signed-in page. The menu beside it comes from `SiteFrame`. */
export function DashboardShell({
  title,
  children,
  padded = true,
}: {
  title?: string;
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <RequireAuth>
      <section className={padded ? "container-page pt-6 pb-12 lg:pt-8" : undefined}>
        {title ? <h1 className="mb-6 text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1> : null}
        {children}
      </section>
    </RequireAuth>
  );
}
