import { siteConfig } from "@/lib/site-config";

/** Marks a section that still runs on sample data. The wording is `sampleLabel` in the site config. */
export function SampleLabel() {
  if (!siteConfig.sampleLabel) return null;
  return (
    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[0.75rem] leading-4 font-medium whitespace-nowrap text-muted-foreground">{siteConfig.sampleLabel}</span>
  );
}
