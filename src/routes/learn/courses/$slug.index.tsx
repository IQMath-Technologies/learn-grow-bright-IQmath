import { createFileRoute } from "@tanstack/react-router";

import { CatalogDetail } from "@/components/app/CatalogDetail";

export const Route = createFileRoute("/learn/courses/$slug/")({
  validateSearch: (search: Record<string, unknown>) => {
    const tab = search["tab"];
    return tab === "Modules" ? { tab: "Modules" as const } : {};
  },
  head: () => ({ meta: [{ title: "Course | IQmath Technologies" }] }),
  component: CourseDetail,
});

function CourseDetail() {
  const { slug } = Route.useParams();
  return <CatalogDetail kind="course" slug={slug} />;
}
