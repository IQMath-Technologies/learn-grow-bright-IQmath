import { AppLink } from "@/components/common/AppLink";
import { ScrollRow } from "@/components/common/ScrollRow";
import { artForHref } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { menuHref, siteMenu, type AreaId } from "@/lib/site-data";

const order: AreaId[] = ["compete", "learn", "practice", "resources"];
const links = order.flatMap((area) => siteMenu.find((group) => group.area === area)?.links ?? []);

/** One tile for every section of the site, competitions first. */
export function CategoryTiles() {
  const { user } = useSession();
  return (
    <ScrollRow label="Sections">
      {links.map((link) => (
        <li key={link.href} className="relative flex w-36 flex-col rounded-2xl bg-primary-soft p-3 hover:bg-secondary lg:w-40">
          <AppLink href={menuHref(link.href, Boolean(user))} className="min-h-10 leading-tight font-bold text-navy after:absolute after:inset-0">
            {link.name}
          </AppLink>
          <img src={artForHref(menuHref(link.href, false))} alt="" width={600} height={600} className="mt-auto aspect-square w-full object-contain" />
        </li>
      ))}
    </ScrollRow>
  );
}
