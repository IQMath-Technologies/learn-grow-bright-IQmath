
import { useRouterState } from "@tanstack/react-router";
import { CalendarDays, Clock, Heart, MapPin, Users } from "lucide-react";
import { toast } from "sonner";

import { ListingActionButton } from "@/components/app/ListingActionButton";
import { AppLink } from "@/components/common/AppLink";
import { listingHref, type Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import { listingMeta, type CatalogItem } from "@/lib/catalog-index";
import { usePushPath } from "@/lib/nav";
import { imageForItem } from "@/lib/item-images";
import { useActivity } from "@/lib/activity";
import { listingTitle } from "@/lib/listing-title";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { handOver } from "@/lib/use-kept-draft";

export function OpportunityCard({
  item,
  variant = "list",
  surface,
}: {
  item: CatalogItem;
  variant?: "list" | "poster" | "compact" | "rail";
  surface?: Surface;
}) {
  const { user } = useSession();
  const { state, toggleSave } = useActivity();
  const pushPath = usePushPath();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const saved = state.saved.includes(item.id);
  const href = listingHref(item, surface ?? (pathname.startsWith("/dashboard") ? "app" : "public"));
  const title = listingTitle(item, Boolean(user));
  const visibleTags = item.tags.slice(0, 3);
  const extraTags = item.tags.length - visibleTags.length;

  const save = () => {
    if (!user) {
      handOver("save", item.id);
      toast("Log in and we save it for you.");
      pushPath(loginPath(`${window.location.pathname}${window.location.search}`));
      return;
    }
    toggleSave(item.id);
    if (saved) toast("Removed from saved.", { action: { label: "Undo", onClick: () => toggleSave(item.id) } });
  };

  if (variant === "poster") {
    return (
      <AppLink href={href} className="block w-64 shrink-0 sm:w-72">
        <div className="relative flex h-44 flex-col justify-end overflow-hidden rounded-2xl p-4 text-navy-foreground sm:h-48">
          <img src={imageForItem(item)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-0 bg-linear-to-t from-navy/80 via-navy/20 to-transparent" />
          <span className="relative mb-2 w-fit rounded-full bg-navy/55 px-2 py-1 text-xs font-semibold capitalize">
            {item.mode} {item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}
          </span>
          <p className="relative line-clamp-3 text-lg font-semibold">{title}</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full border border-border px-2.5 py-1 text-xs capitalize text-muted-foreground">
            {item.mode}
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
            {item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-sm font-semibold text-navy">{title}</p>
      </AppLink>
    );
  }

  if (variant === "rail") {
    return (
      <AppLink
        href={href}
        className="block w-[min(18rem,calc(100vw-4.5rem))] shrink-0 rounded-3xl border border-border bg-card p-4 hover:shadow-lift sm:w-72"
      >
        <div className="flex items-start gap-3">
          <img
            src={imageForItem(item)}
            alt=""
            className="size-14 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold text-navy">{title}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{item.organiser}</p>
          </div>
        </div>
        <p className="mt-4 text-xs font-medium text-brand-green-ink">
          {item.prize ?? (item.priceInr === 0 ? "Free" : `₹${item.priceInr}`)}
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs capitalize text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {item.mode}
        </p>
      </AppLink>
    );
  }

  if (variant === "compact") {
    return (
      <article className="rounded-2xl border border-border bg-card p-2.5">
        <AppLink href={href} className="block hover:opacity-90">
          <div className="flex items-start gap-3">
            <img
              src={imageForItem(item)}
              alt=""
              className="size-11 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-semibold text-navy">{title}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.organiser}</p>
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-brand-green-ink">
            {item.prize ?? (item.priceInr === 0 ? "Free" : `₹${item.priceInr}`)}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5" aria-hidden="true" />
            <span className="capitalize">{item.mode}</span>
          </p>
        </AppLink>
        <div className="mt-2">
          <ListingActionButton item={item} />
        </div>
      </article>
    );
  }

  const Meta = item.teamSize ? Users : Clock;
  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 hover:border-primary">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-semibold text-navy">
            <AppLink href={href} className="after:absolute after:inset-0 after:rounded-2xl hover:underline">
              {title}
            </AppLink>
          </h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {item.kind === "live-course" ? `Author: ${item.organiser}` : item.organiser}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-navy">
            {item.kind === "course" ? null : (
              <p className="flex items-center gap-1.5">
                <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
                {listingMeta(item)}
              </p>
            )}
            <p className="flex items-center gap-1.5">
              <Meta className="size-4 text-muted-foreground" aria-hidden="true" />
              {item.teamSize ?? item.duration}
            </p>
            <p className="flex items-center gap-1.5 capitalize">
              <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
              {item.mode}
            </p>
          </div>
        </div>
        <img src={imageForItem(item)} alt="" className="size-16 shrink-0 rounded-md object-cover sm:size-24" />
      </div>
      <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {visibleTags.map((tag) => (
            <span key={tag} className="rounded-sm bg-secondary px-2 py-1 text-xs text-navy">
              {tag}
            </span>
          ))}
          {extraTags > 0 ? <span className="rounded-sm bg-secondary px-2 py-1 text-xs text-navy">+{extraTags}</span> : null}
          {item.prize ? (
            <span className="rounded-sm bg-brand-green-soft px-2 py-1 text-xs text-brand-green-ink">{item.prize}</span>
          ) : item.kind === "live-course" ? (
            <span className="rounded-sm bg-brand-green-soft px-2 py-1 text-xs text-brand-green-ink">
              {item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}
            </span>
          ) : null}
        </div>
        <div className="relative z-10 flex shrink-0 items-center justify-end gap-1">
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-accent"
            aria-label={saved ? `Unsave ${title}` : `Save ${title}`}
            onClick={save}
          >
            <Heart className={cn("size-4", saved ? "fill-primary text-primary" : "")} aria-hidden="true" />
          </button>
          <ListingActionButton item={item} />
        </div>
      </div>
    </article>
  );
}
