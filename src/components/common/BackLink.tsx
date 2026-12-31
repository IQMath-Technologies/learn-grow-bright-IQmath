import { ArrowLeft } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";

/** The way back to the page this one belongs to, above the title. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <AppLink href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-navy">
      <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </AppLink>
  );
}
