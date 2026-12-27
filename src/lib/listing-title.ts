import type { CatalogItem } from "@/lib/catalog";

export function listingTitle(item: CatalogItem, signedIn: boolean) {
  if (signedIn && item.kind === "article") return "Article";
  return item.title;
}
