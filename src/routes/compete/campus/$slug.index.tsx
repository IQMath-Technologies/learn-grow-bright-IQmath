import { createFileRoute } from "@tanstack/react-router";

import { CatalogDetail } from "@/components/app/CatalogDetail";

export const Route = createFileRoute("/compete/campus/$slug/")({
  head: () => ({ meta: [{ title: "Campus Challenge | IQmath Technologies" }] }),
  component: CampusDetail,
});

function CampusDetail() {
  const { slug } = Route.useParams();
  return <CatalogDetail kind="campus" slug={slug} />;
}
