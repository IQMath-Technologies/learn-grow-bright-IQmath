import type { ReactNode } from "react";

import { finishFor } from "@/lib/finishes";
import { cn } from "@/lib/utils";

/** The top of a section page: a band in the section's colour with its drawing, or a plain title when there is no drawing. */
export function PageTitle({ title, description, art }: { title: string; description?: ReactNode; art?: string | undefined }) {
  const text = (
    <>
      <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
      {description ? <p className="mt-2 max-w-xl text-pretty text-navy/80">{description}</p> : null}
    </>
  );
  if (!art) return <div className="container-page pt-6 lg:pt-8">{text}</div>;
  return (
    <div className="container-page pt-4 lg:pt-6">
      <div className={cn("flex items-center justify-between gap-6 overflow-hidden rounded-3xl px-5 sm:px-6 lg:px-12", finishFor(art, "strong"))}>
        <div className="min-w-0 py-8 lg:py-12">{text}</div>
        <img src={art} alt="" width={600} height={600} className="hidden size-40 shrink-0 object-contain sm:block lg:size-52" />
      </div>
    </div>
  );
}
