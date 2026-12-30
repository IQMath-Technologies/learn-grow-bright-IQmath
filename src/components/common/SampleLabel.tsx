import { siteConfig } from "@/lib/site-config";

/** Marks a section that still runs on sample data. The wording is `sampleLabel` in the site config. */
export function SampleLabel() {
  if (!siteConfig.sampleLabel) return null;
  return (
    <span className="shrink-0 rounded-full bg-warn-soft px-2 py-0.5 text-[0.6875rem] font-medium whitespace-nowrap text-warn-ink">{siteConfig.sampleLabel}</span>
  );
}
