import { AppLink } from "@/components/common/AppLink";
import { FinishIcon } from "@/components/common/FinishIcon";
import { SampleLabel } from "@/components/common/SampleLabel";
import { artForHref } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { menuHref, siteMenu } from "@/lib/site-data";
import { siteConfig } from "@/lib/site-config";

const links = siteMenu.find((group) => group.area === "practice")?.links ?? [];

/** The side panel of the competitions pages: where to practise before entering. */
export function GetReady() {
  const { user } = useSession();
  const hasUnfinishedSections =
  links.some((link) => link.sample) ||
  !siteConfig.finishedSections.practiceTests;
  return (
    <section className="rounded-2xl border border-border p-5">
      <h2 className="flex items-center justify-between gap-2 font-semibold text-navy">
        Get ready
        {hasUnfinishedSections ? <SampleLabel /> : null}
      </h2>
      <ul className="mt-2 divide-y divide-border">
        {links.map((link) => (
          <li key={link.href} className="relative flex items-center gap-3 min-h-14 py-2">
            <FinishIcon icon={link.icon} art={artForHref(menuHref(link.href, false))} large />
            <AppLink href={menuHref(link.href, Boolean(user))} className="text-sm font-medium text-navy after:absolute after:inset-0 hover:text-primary">
              {link.name}
            </AppLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
