import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";

/** The small card of the home page rows: picture, title and who runs it on a tint, two facts below. */
export function ItemTile({ href, image, title, by, facts }: { href: string; image: string; title: string; by: string; facts: ReactNode }) {
  return (
    <article className="relative flex h-full w-64 flex-col overflow-hidden rounded-2xl border border-border bg-card hover:border-primary">
      <div className="flex flex-1 flex-col bg-primary-soft p-4">
        <img src={image} alt="" loading="lazy" className="size-14 rounded-xl bg-card object-cover" />
        <h3 className="mt-3 line-clamp-2 leading-snug font-bold text-navy">
          <AppLink href={href} className="after:absolute after:inset-0">
            {title}
          </AppLink>
        </h3>
        <p className="mt-1 truncate text-sm text-muted-foreground">{by}</p>
      </div>
      <div className="space-y-1.5 p-4 text-sm text-muted-foreground">{facts}</div>
    </article>
  );
}

/** One fact with its icon, such as the days left or the place. */
export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-primary">
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </p>
  );
}
