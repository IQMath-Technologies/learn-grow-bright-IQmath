import type { ReactNode } from "react";

import { BackLink } from "@/components/common/BackLink";
import { cn } from "@/lib/utils";

/** A page with one form: what it is for on the left, the form on the right. On phones the form follows the title. */
export function FormPage({
  title,
  intro,
  aside,
  back,
  children,
}: {
  title: string;
  intro: ReactNode;
  aside?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div className={cn("container-page pb-12", back ? "pt-2 lg:pt-4" : "pt-8 lg:pt-12")}>
      {back ? <BackLink {...back} /> : null}
      <div
        className={cn(
          "grid gap-y-6 lg:grid-cols-[minmax(0,1fr)_34rem] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-8",
          back && "mt-2",
        )}
      >
        <header>
          <h1 className="text-3xl font-semibold text-balance wrap-anywhere text-navy lg:text-4xl">{title}</h1>
          <div className="mt-3 max-w-[32rem] text-pretty text-muted-foreground lg:text-lg">{intro}</div>
        </header>
        <div className="min-w-0 lg:row-span-2">{children}</div>
        {aside ? <div className="max-w-[32rem]">{aside}</div> : null}
      </div>
    </div>
  );
}
