import { useEffect } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { OpportunityCard } from "@/components/app/OpportunityCard";
import { AppLink } from "@/components/common/AppLink";
import { ItemDetails, ItemPage, type ItemFact } from "@/components/practice/ItemPage";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { appItemHref, isPublicReadable, publicActionLabel, sectionHref, type Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import { kindPaths, type CatalogItem } from "@/lib/catalog";
import { listingDate, listingMeta, relatedItems } from "@/lib/catalog-index";
import { listingActionLabel } from "@/lib/listing-action";
import { listingTitle } from "@/lib/listing-title";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { workspaceTitle } from "@/lib/site-data";

/** The page of one skill topic, coding problem or article. */
export function PracticeItemPage({ item, surface = "public" }: { item: CatalogItem | undefined; surface?: Surface }) {
  const { user } = useSession();
  const activity = useActivity();
  const pushPath = usePushPath();

  useEffect(() => {
    if (item && user) activity.viewItem(item.id);
  }, [activity, item, user]);

  if (!item) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Listing not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  const enrolled = activity.state.enrolled.includes(item.id);
  const signInHref = loginPath(appItemHref(item));
  const section = kindPaths[item.kind];
  const related = relatedItems(item, 2);

  const start = () => {
    if (item.kind === "article" && (surface === "public" || user)) {
      pushPath(`/resources/articles/${item.slug}/read`);
      return;
    }
    if (!user) {
      toast.error("Sign in to continue.");
      pushPath(signInHref);
      return;
    }
    if (surface === "public") {
      pushPath(appItemHref(item));
      return;
    }
    if (!enrolled) {
      activity.enroll(item.id, item.title);
      toast.success("Enrolled.");
    }
    pushPath(item.kind === "skill-topic" ? `/practice/skills/${item.slug}/play` : `/practice/coding/${item.slug}/solve`);
  };

  const label =
    surface === "public" ? publicActionLabel(item, Boolean(user)) : listingActionLabel(item, { signedIn: true, enrolled, registered: false });

  const facts: ItemFact[] = [
    ["Topic", item.category],
    ["Level", item.level],
    ["Time", item.duration],
    ["Where", <span key="mode" className="capitalize">{item.mode}</span>],
    ...(item.startsOn ? [["Starts", listingDate(item.startsOn)] as const] : []),
    [item.endsOn ? "Closes" : "Status", item.endsOn ? listingDate(item.endsOn) : listingMeta({ ...item, startsOn: "" })],
    ["Price", item.priceInr === 0 ? "Free" : `₹${item.priceInr}`],
    ["By", item.organiser],
  ];

  return (
    <ItemPage
      item={item}
      title={listingTitle(item, Boolean(user))}
      back={{ href: sectionHref(section, surface), label: workspaceTitle(section.slice(1)) ?? "Back" }}
      facts={facts}
      action={
        <Button type="button" size="xl" onClick={start}>
          {label}
        </Button>
      }
      note={
        !user && !isPublicReadable(item.kind) ? (
          <>
            You need an account for this.{" "}
            <AppLink href={signInHref} className="font-semibold text-navy underline underline-offset-4">
              Log in
            </AppLink>
          </>
        ) : null
      }
    >
      <ItemDetails item={item} />
      {related.length > 0 ? (
        <section>
          <h2 className="text-2xl font-semibold text-navy">More like this</h2>
          <div className="mt-4 grid gap-4">
            {related.map((other) => (
              <OpportunityCard key={other.id} item={other} surface={surface} />
            ))}
          </div>
        </section>
      ) : null}
    </ItemPage>
  );
}
