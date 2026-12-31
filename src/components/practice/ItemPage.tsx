import { Heart, Share2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { BackLink } from "@/components/common/BackLink";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { imageForItem } from "@/lib/item-images";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { handOver } from "@/lib/use-kept-draft";

export type ItemFact = readonly [label: string, value: ReactNode];

/**
 * One test, problem, interview, track or article: what it is, then the card with the facts and the
 * main button, then the details. The card sits beside the text on wide screens and above it on phones.
 */
export function ItemPage({
  item,
  title,
  back,
  facts,
  action,
  note,
  children,
}: {
  item: CatalogItem;
  title: string;
  back: { href: string; label: string };
  facts: readonly ItemFact[];
  action?: ReactNode;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="container-page pt-2 pb-12 lg:pt-4">
      <BackLink {...back} />
      <div className="mt-2 grid gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-10">
        <header>
          <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
          <p className="mt-3 max-w-[36rem] text-pretty text-muted-foreground lg:text-lg">{item.summary}</p>
        </header>
        <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:row-span-2 lg:p-6">
          <img src={imageForItem(item)} alt="" className="mb-5 hidden aspect-[16/9] w-full rounded-md object-cover lg:block" />
          <dl className="space-y-2 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium text-navy">{value}</dd>
              </div>
            ))}
          </dl>
          {action ? <div className="mt-5 grid grid-cols-1 gap-2">{action}</div> : null}
          {note ? <p className="mt-3 text-sm text-pretty text-muted-foreground">{note}</p> : null}
          <ItemTools item={item} />
        </aside>
        <div className="min-w-0 space-y-8 lg:space-y-12">{children}</div>
      </div>
    </div>
  );
}

function ItemTools({ item }: { item: CatalogItem }) {
  const { user } = useSession();
  const { state, toggleSave } = useActivity();
  const pushPath = usePushPath();
  const saved = state.saved.includes(item.id);
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3">
      <Button
        type="button"
        variant="ghost"
        className="h-11 lg:h-11"
        aria-pressed={saved}
        onClick={() => {
          if (!user) {
            handOver("save", item.id);
            toast("Log in and we save it for you.");
            pushPath(loginPath(`${window.location.pathname}${window.location.search}`));
            return;
          }
          toggleSave(item.id);
          if (saved) toast("Removed from saved.", { action: { label: "Undo", onClick: () => toggleSave(item.id) } });
        }}
      >
        <Heart className={cn("size-4", saved ? "fill-current" : "")} aria-hidden="true" />
        {saved ? "Saved" : "Save"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="h-11 lg:h-11"
        onClick={() => {
          void navigator.clipboard.writeText(window.location.href).then(
            () => toast.success("Link copied"),
            () => toast.error("Could not copy the link"),
          );
        }}
      >
        <Share2 className="size-4" aria-hidden="true" />
        Share
      </Button>
    </div>
  );
}

/** One titled part of an item page. */
export function ItemSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-balance text-navy">{title}</h2>
      <div className="mt-3 max-w-[40rem] text-pretty text-muted-foreground">{children}</div>
    </section>
  );
}

/** What is included, who it is for and the common questions, as written in the catalogue. */
export function ItemDetails({ item, about }: { item: CatalogItem; about?: ReactNode }) {
  return (
    <>
      <ItemSection title="What you get">
        {about}
        <p>{item.description}</p>
        {item.whatYouGet.length > 0 ? (
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {item.whatYouGet.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        ) : null}
        {item.tags.length > 0 ? (
          <ul aria-label="Topics" className="mt-4 flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-navy">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </ItemSection>
      <ItemSection title="Who it is for">
        <p>{item.eligibility}</p>
      </ItemSection>
      {item.faqs.length > 0 ? (
        <ItemSection title="Common questions">
          <dl className="divide-y divide-border border-y border-border">
            {item.faqs.map((faq) => (
              <div key={faq.q} className="py-4">
                <dt className="font-semibold text-navy">{faq.q}</dt>
                <dd className="mt-1">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </ItemSection>
      ) : null}
    </>
  );
}
