import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const tones = {
  info: "bg-primary-soft text-navy",
  good: "bg-brand-green-soft text-brand-green-ink",
  warn: "bg-warn-soft text-warn-ink",
  bad: "border border-destructive/40 bg-card text-destructive",
};

export type Tone = keyof typeof tones;

/** A message that stays on the page. `bad` ones are read out at once by screen readers. */
export function Notice({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cn("rounded-xl px-4 py-3 text-sm", tones[tone], className)}>
      {children}
    </div>
  );
}

export function Problem({ message, className }: { message: string | null; className?: string }) {
  return message ? (
    <Notice tone="bad" {...(className ? { className } : {})}>
      {message}
    </Notice>
  ) : null;
}

const badgeTones = {
  info: "bg-primary-soft text-primary",
  good: "bg-brand-green-soft text-brand-green-ink",
  warn: "bg-warn-soft text-warn-ink",
  bad: "bg-destructive text-destructive-foreground",
  quiet: "bg-secondary text-secondary-foreground",
};

export type BadgeTone = keyof typeof badgeTones;

export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold", badgeTones[tone])}>{children}</span>
  );
}
