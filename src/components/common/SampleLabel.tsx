import { siteConfig } from "@/lib/site-config";

/**
 * Marks a section that still runs on sample data. The wording is `sampleLabel` in the site config.
 * `quiet` is the small grey "Soon" for menus, where the full label would be louder than the section's name.
 */
export function SampleLabel({ quiet = false }: { quiet?: boolean }) {
  if (!siteConfig.sampleLabel) return null;
  if (quiet) {
    return (
      <span className="shrink-0 text-xs font-normal text-muted-foreground">
        <span aria-hidden="true">Soon</span>
        <span className="sr-only">{siteConfig.sampleLabel}</span>
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[0.75rem] leading-4 font-medium whitespace-nowrap text-muted-foreground">{siteConfig.sampleLabel}</span>
  );
}
