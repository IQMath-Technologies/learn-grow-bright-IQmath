import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/learn/courses/")({
  head: () => ({ meta: [{ title: "Courses | IQmath Technologies" }] }),
  component: () => (
    <KindListing title="Courses" description="Lessons you can take at your own pace." kind="course" />
  ),
});
