import type { CatalogItem, ListingKind } from "@/lib/catalog";
import { kindPaths } from "@/lib/catalog";

export const eventKinds = ["workshop", "competition", "hackathon", "campus"] as const;
export type EventKind = (typeof eventKinds)[number];

export function isEventKind(kind: ListingKind): kind is EventKind {
  return eventKinds.some((entry) => entry === kind);
}

export function eventPublicPath(kind: EventKind) {
  return kindPaths[kind];
}

export function eventDetailHref(item: CatalogItem, surface: "public" | "app") {
  const path = `${kindPaths[item.kind]}/${item.slug}`;
  return surface === "app" ? `/dashboard/catalog${path}` : path;
}

export function eventRegisterHref(item: CatalogItem, surface: "public" | "app") {
  return `${eventDetailHref(item, surface)}/register`;
}

export function eventTeamHref(item: CatalogItem, surface: "public" | "app") {
  return `${eventDetailHref(item, surface)}/team`;
}

export function eventSubmitHref(item: CatalogItem, surface: "public" | "app") {
  return `${eventDetailHref(item, surface)}/submit`;
}

export function eventCta(kind: EventKind, registered: boolean) {
  if (registered) {
    if (kind === "hackathon") return "Open team";
    if (kind === "competition") return "View contest";
    if (kind === "campus") return "View league";
    return "View workshop";
  }
  if (kind === "competition") return "Enter contest";
  if (kind === "hackathon") return "Participate";
  if (kind === "campus") return "Join league";
  return "Register now";
}

export function eventTabLabels(kind: EventKind) {
  if (kind === "workshop") return ["Upcoming", "Ongoing", "Completed"] as const;
  return ["Upcoming", "Active", "Completed"] as const;
}

export function eventPhase(item: CatalogItem): "upcoming" | "active" | "completed" {
  if (item.status === "ended" || item.status === "recorded") return "completed";
  if (item.status === "upcoming") return "upcoming";
  return "active";
}

export function eventDetailTabs(kind: EventKind) {
  if (kind === "workshop") {
    return ["Overview", "Information", "Agenda", "Trainer", "Eligibility", "Benefits", "FAQs", "Contact"] as const;
  }
  if (kind === "competition") {
    return ["Overview", "Rounds", "Rules", "Prizes", "Schedule", "FAQs", "Contact"] as const;
  }
  if (kind === "hackathon") {
    return [
      "Overview",
      "Details",
      "Problems",
      "Rules",
      "Prizes",
      "Judging",
      "Schedule",
      "Mentors",
      "Sponsors",
      "FAQs",
    ] as const;
  }
  return ["Overview", "League", "Eligibility", "Rounds", "Leaderboard", "FAQs", "Contact"] as const;
}
