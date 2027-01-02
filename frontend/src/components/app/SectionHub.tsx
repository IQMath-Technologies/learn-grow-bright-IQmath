import { OpportunityCard } from "@/components/app/OpportunityCard";
import { AppLink } from "@/components/common/AppLink";
import { PageTitle } from "@/components/common/PageTitle";
import { SectionHeading } from "@/components/common/SectionHeading";
import { SampleLabel } from "@/components/common/SampleLabel";
import type { AreaId } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { openItems } from "@/lib/catalog-index";
import { finishFor } from "@/lib/finishes";
import { artForHref } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { areas, menuHref, siteMenu } from "@/lib/site-data";
import { cn } from "@/lib/utils";

export function SectionHub({ areaId }: { areaId: AreaId }) {
  const area = areas.find((entry) => entry.id === areaId);
  const group = siteMenu.find((entry) => entry.area === areaId);
  const { user } = useSession();
  const { items: catalogItems } = useCatalog();
  if (!area || !group) return null;

  // The strip on top already says it when the whole area is still being built.
  const allSample = group.links.every((link) => link.sample);
  const items = catalogItems.filter((item) => item.area === areaId);
  const shown = [...new Set([...items.filter((item) => item.featured), ...openItems(items)])].slice(0, 12);

  return (
    <div className="pb-12">
      <PageTitle title={group.title} description={area.description} art={artForHref(area.href)} />
      <div className="container-page space-y-8 pt-6 lg:space-y-12 lg:pt-8">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:has-[>:nth-child(4):last-child]:grid-cols-4 xl:grid-cols-5">
          {group.links.map((link) => (
            <li
              key={link.href}
              className={cn("group/tile card-hover relative flex flex-col items-start rounded-3xl p-5 max-md:last:odd:col-span-2 max-md:last:odd:flex-row max-md:last:odd:items-center max-md:last:odd:justify-between", finishFor(artForHref(menuHref(link.href, false)), "soft"))}
            >
              <h2 className="mb-2 leading-tight font-semibold text-navy sm:text-xl">
                <AppLink href={menuHref(link.href, Boolean(user))} className="after:absolute after:inset-0">
                  {link.name}
                </AppLink>
              </h2>
              {link.sample && !allSample ? <SampleLabel /> : null}
              <img
                src={artForHref(menuHref(link.href, false))}
                alt=""
                width={600}
                height={600}
                className="mx-auto mt-auto aspect-square w-full max-w-52 object-contain pt-3 max-md:group-odd/tile:group-last/tile:m-0 max-md:group-odd/tile:group-last/tile:w-2/5 max-md:group-odd/tile:group-last/tile:pt-0"
              />
            </li>
          ))}
        </ul>
        {shown.length > 0 ? (
          <section>
            <SectionHeading title="Featured and open now" />
            <div className="mt-4 grid gap-4 lg:mt-6 lg:gap-5 xl:grid-cols-2">
              {shown.map((item) => (
                <OpportunityCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
