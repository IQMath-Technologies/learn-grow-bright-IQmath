import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** A row that scrolls sideways: by touch on a phone, and with the two arrows on a computer. */
export function ScrollRow({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const move = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow =
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-navy shadow-soft hover:bg-primary-soft lg:group-hover/row:inline-flex lg:group-focus-within/row:inline-flex";
  return (
    <div className="group/row relative">
      <button type="button" className={`${arrow} -left-4`} aria-label={`${label}: back`} onClick={() => move(-1)}>
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <ul ref={row} className="scroll-row -my-2 py-2">
        {children}
      </ul>
      <button type="button" className={`${arrow} -right-4`} aria-label={`${label}: more`} onClick={() => move(1)}>
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
