import { useRouterState } from "@tanstack/react-router";
import { ChevronRight, Home, LayoutDashboard } from "lucide-react";
import { useId, useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { SampleLabel } from "@/components/common/SampleLabel";
import { withSearch } from "@/lib/auth-path";
import { useSession } from "@/lib/session";
import { accountMenu, menuHref, publicMenu, siteMenu, type SiteMenuGroup, type SiteMenuLink } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const home: SiteMenuLink = { name: "Home", href: "/", icon: Home };
const overview: SiteMenuLink = { name: "Overview", href: "/dashboard", icon: LayoutDashboard };
const sections = [...siteMenu.flatMap((group) => group.links), ...accountMenu];
const areaIcons = Object.fromEntries(publicMenu.map(({ area, icon }) => [area, icon]));

function matches(href: string, pathname: string, here: string) {
  if (href.includes("?")) return here.startsWith(href);
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The menu link of the page on screen, whether it was opened by its public or its signed-in address. */
export function useActiveLink() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const here = useRouterState({ select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? "") });
  if (pathname === "/") return home;
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/entries")) return overview;
  return sections
    .filter(({ href }) => matches(href, pathname, here) || matches(menuHref(href, false), pathname, here))
    .toSorted((left, right) => right.href.length - left.href.length)[0];
}

interface MenuProps {
  folded?: boolean;
  onNavigate?: () => void;
}

/** Every section of the site. The side menu on a computer and the sheet on a phone both show this. */
export function MenuLinks({ folded = false, onNavigate }: MenuProps) {
  const active = useActiveLink();
  const { user } = useSession();
  const top = user ? [home, overview] : [home];
  return (
    <>
      {top.map((link) => (
        <MenuLink key={link.href} link={link} active={active === link} folded={folded} onNavigate={onNavigate} />
      ))}
      {siteMenu.map((group) =>
        folded ? (
          <ul key={group.area} aria-label={group.title} className="mt-2 border-t border-border pt-2">
            {group.links.map((link) => (
              <li key={link.href}>
                <MenuLink link={link} href={menuHref(link.href, Boolean(user))} active={active === link} folded onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        ) : (
          <MenuGroup key={group.area} group={group} active={active} signedIn={Boolean(user)} onNavigate={onNavigate} />
        ),
      )}
    </>
  );
}

/** One area: its name opens the area's page, the arrow opens the list of its sections. */
function MenuGroup({
  group,
  active,
  signedIn,
  onNavigate,
}: {
  group: SiteMenuGroup;
  active: SiteMenuLink | undefined;
  signedIn: boolean;
  onNavigate: (() => void) | undefined;
}) {
  const listId = useId();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [choice, setChoice] = useState<boolean | null>(null);
  const href = menuHref(group.href, signedIn);
  const holdsPage = active ? group.links.includes(active) : false;
  const onAreaPage = !active && (pathname === href || pathname === group.href);
  // Compete is the part that is live, so its list starts open. The others open with their own pages.
  const open = choice ?? (holdsPage || onAreaPage || group.area === "compete");
  const allSample = group.links.every((link) => link.sample);
  const Icon = areaIcons[group.area];
  const lit = onAreaPage || (holdsPage && !open);

  return (
    <div className="mt-1">
      <div className={cn("flex items-center rounded-lg", lit ? "bg-primary-soft text-primary" : "text-foreground hover:bg-muted")}>
        <AppLink
          href={href}
          aria-current={onAreaPage ? "page" : undefined}
          className={cn("flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg pl-2.5 text-sm lg:min-h-9", (lit || holdsPage) && "font-semibold")}
          {...(onNavigate ? { onClick: onNavigate } : {})}
        >
          {Icon ? <Icon className={cn("size-4.5 shrink-0", lit || holdsPage ? "text-primary" : "text-muted-foreground")} aria-hidden="true" /> : null}
          <span className="flex-1">{group.title}</span>
          {allSample ? <SampleLabel /> : null}
        </AppLink>
        <button
          type="button"
          aria-label={`${group.title} sections`}
          aria-expanded={open}
          aria-controls={listId}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-primary lg:size-9"
          onClick={() => setChoice(!open)}
        >
          <ChevronRight className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-90")} aria-hidden="true" />
        </button>
      </div>
      <ul id={listId} hidden={!open} className="my-1 ml-4.5 border-l border-border pl-2.5">
        {group.links.map((link) => (
          <li key={link.href}>
            <MenuLink
              link={link}
              href={menuHref(link.href, signedIn)}
              active={active === link}
              folded={false}
              nested
              labelled={!allSample}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AccountLinks({ folded = false, onNavigate }: MenuProps) {
  const active = useActiveLink();
  return accountMenu.map((link) => <MenuLink key={link.href} link={link} active={active === link} folded={folded} onNavigate={onNavigate} />);
}

function MenuLink({
  link,
  href = link.href,
  active,
  folded,
  nested = false,
  labelled = true,
  onNavigate,
}: {
  link: SiteMenuLink;
  href?: string;
  active: boolean;
  folded: boolean;
  /** True inside an area's list, where the area already shows the icon. */
  nested?: boolean;
  /** False when the heading above already carries the "Coming soon" label. */
  labelled?: boolean;
  onNavigate?: (() => void) | undefined;
}) {
  return (
    <AppLink
      href={href}
      aria-current={active ? "page" : undefined}
      {...(folded ? { title: link.name, "aria-label": link.name } : {})}
      className={cn(
        "flex min-h-11 items-center gap-2.5 rounded-lg text-sm lg:min-h-8",
        folded ? "justify-center" : "px-2.5",
        active ? "bg-primary-soft font-semibold text-primary" : "text-foreground hover:bg-muted",
      )}
      {...(onNavigate ? { onClick: onNavigate } : {})}
    >
      {nested ? null : <link.icon className={cn("size-4.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />}
      {folded ? null : (
        <>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 py-1">
            {link.name}
            {link.sample && labelled ? <SampleLabel /> : null}
          </span>
        </>
      )}
    </AppLink>
  );
}
