import { createFileRoute } from "@tanstack/react-router";

import { ContentPage } from "@/components/common/ContentPage";
import { pageContent } from "@/lib/page-content";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: pageTitle("Privacy") }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <ContentPage page={pageContent.privacy} />;
}
