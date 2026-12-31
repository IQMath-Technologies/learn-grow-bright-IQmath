import type { ReactNode } from "react";

export function EmptyState({ title, note, action }: { title: string; note: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-8 text-center lg:py-12">
      <img src="/icons/empty.png" alt="" className="mx-auto size-28 object-contain lg:size-32" />
      <p className="mt-3 text-lg font-semibold text-navy">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-pretty text-muted-foreground">{note}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
