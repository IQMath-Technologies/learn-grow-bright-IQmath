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
      <section className={padded ? "container-page py-5 lg:py-8" : undefined}>
        {title ? <h1 className="mb-5 text-2xl font-bold text-navy sm:text-3xl">{title}</h1> : null}
        {children}
      </section>
    </RequireAuth>
  );
}
