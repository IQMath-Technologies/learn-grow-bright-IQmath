import { useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useId, useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { SampleLabel } from "@/components/common/SampleLabel";
import { home, menuGroups, rowsOf, useActiveArea, useActiveLink, type MenuGroup } from "@/components/layout/menu";
import { useSession } from "@/lib/session";
import { menuHref, type AreaId, type SiteMenuLink } from "@/lib/site-data";
import { cn } from "@/lib/utils";

/** Home and the four areas, with one area open at a time. */
export function MenuLinks() {
  const active = useActiveLink();
  const area = useActiveArea();
  const { user } = useSession();
  // What the visitor opened by hand, kept until they move to another area.
  const [choice, setChoice] = useState<{ from: AreaId | undefined; open: AreaId | null } | null>(null);
  // Compete is our main feature, so it is the open one on pages that belong to no area.
  const open = choice && choice.from === area ? choice.open : (area ?? "compete");
  const signedIn = Boolean(user);

  return (
    <ul className="space-y-1">
      <li>
        <AppLink href="/" aria-current={active === home ? "page" : undefined} className={cn(rowClass(active === home), "gap-2.5 px-2.5 lg:min-h-9")}>
          <home.icon className={iconClass(active === home)} aria-hidden="true" />
          {home.name}
        </AppLink>
      </li>
      {menuGroups.map((group) => (
        <li key={group.area}>
          <AreaRows
            group={group}
            active={active}
            signedIn={signedIn}
            open={open === group.area}
            onToggle={() => setChoice({ from: area, open: open === group.area ? null : group.area })}
          />
        </li>
      ))}
    </ul>
  );
}

const rowClass = (active: boolean) =>
  cn("flex min-h-11 items-center rounded-lg text-sm", active ? "bg-primary-soft font-semibold text-primary" : "text-foreground hover:bg-muted");
const iconClass = (active: boolean) => cn("size-4.5 shrink-0", active ? "text-primary" : "text-muted-foreground");

/** One area: its name opens the area's page, the arrow opens the list of its sections. */
function AreaRows({
  group,
  active,
  signedIn,
  open,
  onToggle,
}: {
  group: MenuGroup;
  active: SiteMenuLink | undefined;
  signedIn: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const listId = useId();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const onThisArea = useActiveArea() === group.area;
  const rows = rowsOf(group, signedIn);
  const href = menuHref(group.href, signedIn);
  // A section without a row, such as hackathons, lights the page that holds it. Hosting has its own button.
  const current = active && !rows.includes(active) && pathname === group.href ? rows[0] : active;
  const onAreaPage = !active && [group.href, menuHref(group.href, false)].includes(pathname);
  const lit = onAreaPage || (onThisArea && !open);
  const allSample = group.all.every((link) => link.sample);

  return (
    <>
      <div className={cn("flex items-center rounded-lg", lit ? "bg-primary-soft text-primary" : "text-foreground hover:bg-muted")}>
        <AppLink
          href={href}
          aria-current={onAreaPage ? "page" : undefined}
          className={cn("flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg pl-2.5 text-sm lg:min-h-9", onThisArea && "font-semibold")}
        >
          <group.icon className={iconClass(onThisArea)} aria-hidden="true" />
          <span className="flex-1">{group.title}</span>
          {allSample ? <SampleLabel quiet /> : null}
        </AppLink>
        <button
          type="button"
          aria-label={`${group.title} sections`}
          aria-expanded={open}
          aria-controls={listId}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-primary lg:size-9"
          onClick={onToggle}
        >
          <ChevronRight className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-90")} aria-hidden="true" />
        </button>
      </div>
      <ul id={listId} hidden={!open} className="my-1 pl-7">
        {rows.map((link) => (
          <li key={link.href}>
            <AppLink
              href={menuHref(link.href, signedIn)}
              aria-current={current === link ? "page" : undefined}
              className={cn(rowClass(current === link), "justify-between gap-2 px-2.5 lg:min-h-8")}
            >
              {link.name}
              {link.sample && !allSample ? <SampleLabel quiet /> : null}
            </AppLink>
          </li>
        ))}
      </ul>
    </>
  );
}
