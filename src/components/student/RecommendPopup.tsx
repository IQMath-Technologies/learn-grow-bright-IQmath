import { useEffect, useMemo, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { HomePhoto } from "@/components/common/HomePhoto";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/lib/admin-session";
import { listingHref } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem, ListingKind } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { imageForItem } from "@/lib/item-images";
import { listingTitle } from "@/lib/listing-title";
import {
  isPopupPath,
  nextPopupDelay,
  POPUP_INTERVAL_MS,
  readPopupHistory,
  writePopupHistory,
  type PopupHistory,
} from "@/lib/popup-schedule";
import { useSession } from "@/lib/session";

const FIRST_DELAY_MS = 1_200;

type PopupKind = "recommended" | "new-courses" | "competitions" | "practice" | "updates";

const popupKinds: PopupKind[] = ["recommended", "new-courses", "competitions", "practice", "updates"];

const popupCopy: Record<PopupKind, string> = {
  recommended: "Recommended for you",
  "new-courses": "New courses",
  competitions: "Competitions",
  practice: "Practice",
  updates: "New updates",
};

function popupKind(wave: number): PopupKind {
  return popupKinds[wave % popupKinds.length] ?? "recommended";
}

function itemsOfKind(items: CatalogItem[], kinds: ListingKind[]) {
  return items.filter((item) => kinds.includes(item.kind));
}

function pickItem(kind: PopupKind, items: CatalogItem[], wave: number) {
  const rotate = (list: CatalogItem[]) => {
    if (list.length === 0) return undefined;
    return list[wave % list.length];
  };
  if (kind === "recommended") {
    const courses = items.filter((item) => item.kind === "course");
    const featured = courses.filter((item) => item.featured);
    return rotate(featured.length > 0 ? featured : courses);
  }
  if (kind === "new-courses") {
    return rotate(itemsOfKind(items, ["course", "live-course"]).toReversed());
  }
  if (kind === "competitions") {
    return rotate(itemsOfKind(items, ["competition", "hackathon", "campus"]));
  }
  if (kind === "practice") {
    return rotate(itemsOfKind(items, ["mock-test", "skill-topic", "coding"]));
  }
  const articles = items.filter((item) => item.kind === "article");
  const fresh = items.filter((item) => item.status === "upcoming" || item.status === "live" || item.featured);
  return rotate([...articles, ...fresh]);
}

function nextWave(items: CatalogItem[], previous: number | null) {
  const start = previous === null ? 0 : previous + 1;
  for (let offset = 0; offset < popupKinds.length; offset += 1) {
    const wave = start + offset;
    if (pickItem(popupKind(wave), items, wave)) return wave;
  }
  return null;
}

export function RecommendPopup() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { items, ready } = useCatalog();
  const { user, ready: sessionReady } = useSession();
  const { admin, ready: adminReady } = useAdminSession();
  const [visible, setVisible] = useState(false);
  const [wave, setWave] = useState(0);
  const historyRef = useRef<PopupHistory | null>(null);
  const kind = popupKind(wave);
  const pick = useMemo(() => pickItem(kind, items, wave), [items, kind, wave]);
  const guest = sessionReady && adminReady && !user && !admin;
  const active = guest && ready && items.length > 0 && isPopupPath(pathname);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }
    const compactPhone = window.matchMedia("(max-width: 767px)").matches;
    const shortPhone = window.matchMedia("(max-height: 700px)").matches;
    if (compactPhone && shortPhone) {
      setVisible(false);
      return undefined;
    }
    const firstDelay = compactPhone ? 3_200 : FIRST_DELAY_MS;
    let timer = 0;
    const show = () => {
      const history = readPopupHistory() ?? historyRef.current;
      const now = Date.now();
      if (history && now - history.shownAt < POPUP_INTERVAL_MS && now >= history.shownAt) {
        timer = window.setTimeout(show, nextPopupDelay(history, now, firstDelay));
        return;
      }
      const upcoming = nextWave(items, history?.wave ?? null);
      if (upcoming === null || document.querySelector(".course-video")) {
        timer = window.setTimeout(show, POPUP_INTERVAL_MS);
        return;
      }
      const next = { shownAt: now, wave: upcoming };
      historyRef.current = next;
      writePopupHistory(next);
      setWave(upcoming);
      setVisible(true);
      timer = window.setTimeout(show, POPUP_INTERVAL_MS);
    };
    timer = window.setTimeout(
      show,
      nextPopupDelay(readPopupHistory() ?? historyRef.current, Date.now(), firstDelay),
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [active, items]);

  if (!active || !visible || !pick) return null;

  const itemHref = listingHref(pick, "public");
  const title = listingTitle(pick, false);

  const dismiss = () => {
    setVisible(false);
  };

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-overlay backdrop-blur-[2px]"
        aria-label="Dismiss popup"
        onClick={dismiss}
      />
      <aside className="fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-popup shadow-lift backdrop-blur-md lg:right-4 lg:bottom-4">
        <div className="relative hidden h-36 sm:block">
          <HomePhoto src={imageForItem(pick)} alt={title} className="absolute inset-0" />
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-full bg-popup hover:bg-accent"
            aria-label="Dismiss popup"
            onClick={dismiss}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">{popupCopy[kind]}</p>
              <h2 className="mt-1 font-display text-base font-bold text-navy sm:text-lg">{title}</h2>
            </div>
            <button
              type="button"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent sm:hidden"
              aria-label="Dismiss popup"
              onClick={dismiss}
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 hidden line-clamp-2 text-xs text-muted-foreground sm:block">{pick.summary}</p>
          <Button asChild className="mt-3 h-11 w-full rounded-full">
            <AppLink href={loginPath(itemHref)} onClick={dismiss}>
              Sign in to continue
            </AppLink>
          </Button>
        </div>
      </aside>
    </>
  );
}
