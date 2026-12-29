import { createFileRoute } from "@tanstack/react-router";

import { ContentPage } from "@/components/common/ContentPage";
import { pageContent } from "@/lib/page-content";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: pageTitle("About") }] }),
  component: AboutPage,
});

function AboutPage() {
  return <ContentPage page={pageContent.about} />;
}
