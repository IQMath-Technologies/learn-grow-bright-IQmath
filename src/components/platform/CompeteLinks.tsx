import { ChevronRight } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { SampleLabel } from "@/components/common/SampleLabel";
import { menuGroups, rowsOf } from "@/components/layout/menu";
import { useSession } from "@/lib/session";
import { menuHref } from "@/lib/site-data";

/** The rest of Compete, for phones. On a computer the side menu lists the same places. */
export function CompeteLinks() {
  const { user } = useSession();
  const signedIn = Boolean(user);
  const group = menuGroups.find((entry) => entry.area === "compete");
  if (!group) return null;
  const links = [
    ...rowsOf(group, signedIn).filter((link) => link.href !== group.href),
    { name: "Host a competition", href: "/organise", sample: false },
  ];
  return (
    <nav aria-label="More in Compete" className="mb-5 lg:hidden">
      <ul className="divide-y divide-border rounded-2xl bg-primary-soft px-4">
        {links.map((link) => (
          <li key={link.href}>
            <AppLink href={menuHref(link.href, signedIn)} className="flex min-h-12 items-center gap-2 text-sm font-medium text-navy">
              <span className="flex-1">{link.name}</span>
              {link.sample ? <SampleLabel quiet /> : null}
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </AppLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
