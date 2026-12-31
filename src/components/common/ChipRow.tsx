import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { moveRow, useRowEdges } from "@/components/common/use-row-edges";
import { cn } from "@/lib/utils";

/**
 * One line of small buttons. When they do not fit, the line scrolls sideways and fades at the side
 * that has more; on a computer an arrow appears there too. The chosen button is always in view.
 */
export function ChipRow({ children, className }: { children: ReactNode; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const shown = useRef<Element | null>(null);
  const { before, after } = useRowEdges(row);

  useEffect(() => {
    const line = row.current;
    const chosen = line?.querySelector<HTMLElement>("[aria-current], [aria-pressed='true']");
    if (!line || !chosen || shown.current === chosen) return;
    shown.current = chosen;
    const gap = chosen.getBoundingClientRect().left - line.getBoundingClientRect().left;
    line.scrollLeft += gap - (line.clientWidth - chosen.offsetWidth) / 2;
  });

  // The arrows only repeat what scrolling and the Tab key already do, so they stay out of both.
  const arrow =
    "absolute top-1/2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-navy hover:bg-primary-soft lg:inline-flex";
  return (
    <div className={cn("relative", className)}>
      <div
        ref={row}
        // A button reached with the Tab key comes out from under the fade.
        onFocus={(event) => event.target.matches(":focus-visible") && event.target.scrollIntoView({ inline: "nearest", block: "nearest" })}
        className={cn("chip-row", before && "fade-before", after && "fade-after")}
      >
        {children}
      </div>
      {before ? (
        <button type="button" tabIndex={-1} aria-hidden="true" className={cn(arrow, "left-0")} onClick={() => moveRow(row.current, -1)}>
          <ChevronLeft className="size-4" />
        </button>
      ) : null}
      {after ? (
        <button type="button" tabIndex={-1} aria-hidden="true" className={cn(arrow, "right-0")} onClick={() => moveRow(row.current, 1)}>
          <ChevronRight className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
