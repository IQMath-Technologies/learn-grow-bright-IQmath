import type { LucideIcon } from "lucide-react";

import { finishFor } from "@/lib/finishes";
import { cn } from "@/lib/utils";

/**
 * A line icon on a disc in its section's colour. Use it wherever a drawing would be under about
 * 64 pixels wide, because the drawings turn muddy at that size.
 */
export function FinishIcon({ icon: Icon, art, large = false }: { icon: LucideIcon; art?: string | undefined; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-navy",
        large ? "size-11 rounded-xl" : "size-7 rounded-full",
        art ? finishFor(art, "strong") : "bg-card",
      )}
    >
      <Icon className={large ? "size-5" : "size-4"} strokeWidth={2} />
    </span>
  );
}
