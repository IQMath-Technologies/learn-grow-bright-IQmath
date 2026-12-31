import type { ReactNode } from "react";

/** The moment something important worked: a tick that draws itself once, what happened, and what comes next. */
export function Done({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-4 rounded-2xl bg-brand-green-soft p-5 text-brand-green-ink lg:p-6">
      <svg viewBox="0 0 40 40" className="size-10 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <circle cx="20" cy="20" r="18" pathLength="1" className="draw-once" />
        <path d="M12.5 20.5l5 5 10-11" pathLength="1" strokeLinejoin="round" className="draw-once draw-second" />
      </svg>
      <div className="min-w-0">
        <p className="text-xl font-semibold">{title}</p>
        {children ? <div className="mt-1 text-pretty">{children}</div> : null}
      </div>
    </div>
  );
}
