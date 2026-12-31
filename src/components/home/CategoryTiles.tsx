import { AppLink } from "@/components/common/AppLink";
import { ScrollRow } from "@/components/common/ScrollRow";
import { finishFor } from "@/lib/finishes";
import { artForHref } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { menuHref, siteMenu, type AreaId } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const order: AreaId[] = ["compete", "learn", "practice", "resources"];
const links = order.flatMap((area) => siteMenu.find((group) => group.area === area)?.links ?? []);

/** One tile for every section of the site, competitions first. */
export function CategoryTiles() {
  const { user } = useSession();
  return (
    <ScrollRow label="Sections">
      {links.map((link) => (
        <li key={link.href} className={cn("relative flex card-hover w-36 flex-col rounded-2xl p-4 lg:w-44", finishFor(artForHref(menuHref(link.href, false)), "soft"))}>
          <AppLink href={menuHref(link.href, Boolean(user))} className="min-h-11 leading-tight font-semibold text-navy after:absolute after:inset-0">
            {link.name}
          </AppLink>
          <img src={artForHref(menuHref(link.href, false))} alt="" width={600} height={600} className="mt-auto aspect-square w-full object-contain" />
        </li>
      ))}
    </ScrollRow>
  );
}
