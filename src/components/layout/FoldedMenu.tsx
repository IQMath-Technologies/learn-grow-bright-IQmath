import { Plus } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { SampleLabel } from "@/components/common/SampleLabel";
import { home, menuGroups, rowsOf, useActiveArea, useActiveLink, type MenuGroup } from "@/components/layout/menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSession } from "@/lib/session";
import { menuHref, type SiteMenuLink } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const tileClass = (active: boolean) =>
  cn(
    "flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl text-xs data-[state=open]:bg-muted",
    active ? "bg-primary-soft font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );

/** The narrow menu: the same five places as the open one, each with its name. An area opens its pages beside it. */
export function FoldedMenu({ hosting }: { hosting: boolean }) {
  const { user } = useSession();
  const active = useActiveLink();
  const area = useActiveArea();
  const signedIn = Boolean(user);
  return (
    <ul className="space-y-1">
      <li>
        <AppLink href={menuHref("/organise", signedIn)} aria-label="Host a competition" title="Host a competition" aria-current={hosting ? "page" : undefined} className={tileClass(hosting)}>
          <span className="inline-flex size-7 items-center justify-center rounded-full border border-primary text-primary">
            <Plus className="size-4" aria-hidden="true" />
          </span>
          Host
        </AppLink>
      </li>
      <li>
        <AppLink href={home.href} aria-current={active === home ? "page" : undefined} className={tileClass(active === home)}>
          <home.icon className="size-5" aria-hidden="true" />
          {home.name}
        </AppLink>
      </li>
      {menuGroups.map((group) => (
        <li key={group.area}>
          <AreaTile group={group} lit={area === group.area && !hosting} active={active} signedIn={signedIn} />
        </li>
      ))}
    </ul>
  );
}

function AreaTile({ group, lit, active, signedIn }: { group: MenuGroup; lit: boolean; active: SiteMenuLink | undefined; signedIn: boolean }) {
  const allSample = group.all.every((link) => link.sample);
  const rows = rowsOf(group, signedIn);
  // Compete's own page is its first row. The other areas have a page that shows everything in them.
  const links = rows.some((link) => link.href === group.href) ? rows : [{ name: `All of ${group.title}`, href: group.href }, ...rows];
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className={tileClass(lit)}>
        <group.icon className="size-5" aria-hidden="true" />
        {group.title}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start" sideOffset={10} className="w-56">
        <p className="flex items-center justify-between px-2 pt-1.5 pb-1 text-sm font-semibold text-navy">
          {group.title}
          {allSample ? <SampleLabel quiet /> : null}
        </p>
        {links.map((link) => (
          <DropdownMenuItem key={link.href} asChild className="min-h-10">
            <AppLink href={menuHref(link.href, signedIn)} aria-current={active === link ? "page" : undefined} className="aria-[current=page]:font-semibold">
              <span className="flex-1">{link.name}</span>
              {"sample" in link && link.sample && !allSample ? <SampleLabel quiet /> : null}
            </AppLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
