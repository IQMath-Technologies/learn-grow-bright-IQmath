import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { moveRow, useRowEdges } from "@/components/common/use-row-edges";
import { cn } from "@/lib/utils";

/** A row that scrolls sideways: by touch on a phone, and with the two arrows on a computer. */
export function ScrollRow({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const { before, after } = useRowEdges(row);
  const arrow =
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-navy shadow-lift hover:bg-primary-soft lg:group-hover/row:inline-flex lg:group-focus-within/row:inline-flex";
  return (
    <div className="group/row relative">
      {before ? (
        <button type="button" className={`${arrow} -left-4`} aria-label={`${label}: back`} onClick={() => moveRow(row.current, -1)}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
      ) : null}
      <ul ref={row} className={cn("scroll-row -my-2 py-2", before && "fade-before", after && "fade-after")}>
        {children}
      </ul>
      {after ? (
        <button type="button" className={`${arrow} -right-4`} aria-label={`${label}: more`} onClick={() => moveRow(row.current, 1)}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
