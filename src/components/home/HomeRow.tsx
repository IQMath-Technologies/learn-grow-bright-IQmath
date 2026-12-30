import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { SampleLabel } from "@/components/common/SampleLabel";
import { ScrollRow } from "@/components/common/ScrollRow";
import { SectionHeading } from "@/components/common/SectionHeading";

/** One section of the home page: heading, "View all" and a row of cards. */
export function HomeRow({
  title,
  subtitle,
  href,
  sample = false,
  children,
}: {
  title: string;
  subtitle: string;
  href: string;
  sample?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="container-page mt-10 lg:mt-14">
      <SectionHeading
        title={
          <>
            {title}
            {sample ? <SampleLabel /> : null}
          </>
        }
        subtitle={subtitle}
        action={
          <AppLink
            href={href}
            aria-label={`View all: ${title}`}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-semibold whitespace-nowrap text-primary hover:bg-primary-soft lg:min-h-9"
          >
            View all
          </AppLink>
        }
      />
      <div className="mt-5">
        <ScrollRow label={title}>{children}</ScrollRow>
      </div>
    </section>
  );
}
