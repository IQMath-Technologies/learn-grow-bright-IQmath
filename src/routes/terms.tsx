import { createFileRoute } from "@tanstack/react-router";

import { ContentPage } from "@/components/common/ContentPage";
import { pageContent } from "@/lib/page-content";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: pageTitle("Terms") }] }),
  component: TermsPage,
});

function TermsPage() {
  return <ContentPage page={pageContent.terms} />;
}
