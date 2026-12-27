import { createFileRoute } from "@tanstack/react-router";

import { CourseDynamicPage } from "@/components/learn/CourseDynamicPage";

export const Route = createFileRoute("/learn/courses/$slug/pages/$page")({
  head: () => ({ meta: [{ title: "Course page | IQmath Technologies" }] }),
  component: CoursePageRoute,
});

function CoursePageRoute() {
  const { slug, page } = Route.useParams();
  return <CourseDynamicPage slug={slug} pageSlug={page} />;
}
