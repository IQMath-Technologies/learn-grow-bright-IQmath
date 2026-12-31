import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { finishFor } from "@/lib/finishes";
import { cn } from "@/lib/utils";

interface ItemTileProps {
  href: string;
  image: string;
  /** A drawing is shown whole on its own colour; a photo fills the frame. */
  drawing?: boolean;
  title: string;
  by: string;
  facts: ReactNode;
}

/** The small card of the home page rows: picture, title, who runs it and two facts. */
export function ItemTile({ href, image, drawing = false, title, by, facts }: ItemTileProps) {
  return (
    <article className="card-hover relative flex h-full w-64 flex-col rounded-2xl bg-primary-soft p-2 sm:w-72">
      <div className={cn("aspect-[16/10] overflow-hidden rounded-md", finishFor(image, "strong"))}>
        <img src={image} alt="" loading="lazy" className={drawing ? "size-full object-contain p-3" : "size-full object-cover"} />
      </div>
      <div className="flex flex-1 flex-col p-3 pt-4">
        <h3 className="line-clamp-2 text-lg font-semibold text-navy">
          <AppLink href={href} className="after:absolute after:inset-0">
            {title}
          </AppLink>
        </h3>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">{by}</p>
        <div className="mt-auto space-y-1.5 pt-4 text-sm text-muted-foreground">{facts}</div>
      </div>
    </article>
  );
}

/** One fact with its icon, such as the days left or the place. */
export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </p>
  );
}
