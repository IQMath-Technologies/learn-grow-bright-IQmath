import { useRouterState } from "@tanstack/react-router";
import { Home, LayoutDashboard, ListChecks } from "lucide-react";

import { withSearch } from "@/lib/auth-path";
import { accountMenu, menuHref, publicMenu, siteMenu, type SiteMenuLink } from "@/lib/site-data";

export const home: SiteMenuLink = { name: "Home", href: "/", icon: Home };
export const overview: SiteMenuLink = { name: "Overview", href: "/dashboard", icon: LayoutDashboard };
export const myEntries: SiteMenuLink = { name: "My entries", href: "/dashboard/entries", icon: ListChecks };

/**
 * Sections with a better place than a row of their own: hackathons are a button on the Competitions
 * page, and hosting is the button on top of the menu.
 */
const placedElsewhere = new Set(["/competitions?kind=hackathon", "/organise"]);

/** The four areas in menu order, each with its rows. `/competitions` also gets the visitor's own entries. */
export const menuGroups = publicMenu.flatMap(({ area, icon }) => {
  const group = siteMenu.find((entry) => entry.area === area);
  if (!group) return [];
  const links = group.links.filter((link) => !placedElsewhere.has(link.href));
  return [{ ...group, icon, all: group.links, links }];
});

export type MenuGroup = (typeof menuGroups)[number];

/** The rows of one area. "My entries" only means something once somebody is logged in. */
export function rowsOf(group: MenuGroup, signedIn: boolean) {
  if (group.area !== "compete" || !signedIn) return group.links;
  return [...group.links.slice(0, 1), myEntries, ...group.links.slice(1)];
}

/** The area a link belongs to, also when the menu has no row for it. */
export function groupOf(link: SiteMenuLink | undefined) {
  if (!link) return undefined;
  return menuGroups.find((group) => group.all.includes(link) || (link === myEntries && group.area === "compete"));
}

const sections = [...siteMenu.flatMap((group) => group.links), ...accountMenu, myEntries];

function matches(href: string, pathname: string, here: string) {
  if (href.includes("?")) return here.startsWith(href);
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The menu link of the page on screen, whether it was opened by its public or its signed-in address. */
export function useActiveLink() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const here = useRouterState({ select: (state) => withSearch(state.location.pathname, state.location.searchStr ?? "") });
  if (pathname === "/") return home;
  if (pathname === "/dashboard") return overview;
  return sections
    .filter(({ href }) => matches(href, pathname, here) || matches(menuHref(href, false), pathname, here))
    .toSorted((left, right) => right.href.length - left.href.length)[0];
}

/** The area of the page on screen, on its own page or on one of its sections. */
export function useActiveArea() {
  const active = useActiveLink();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const onArea = ({ href }: MenuGroup) => [href, menuHref(href, false)].some((base) => matches(base, pathname, pathname));
  return (groupOf(active) ?? menuGroups.find(onArea))?.area;
}
