import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { ContactForm } from "@/components/common/ContactForm";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { report?: string } =>
    typeof search["report"] === "string" && /^[a-z0-9-]{1,191}$/.test(search["report"]) ? { report: search["report"] } : {},
  head: () => ({ meta: [{ title: pageTitle("Contact") }] }),
  component: ContactPage,
});

function ContactPage() {
  const { report } = Route.useSearch();
  return (
    <div className="container-page max-w-2xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold text-navy">Contact us</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Questions about one competition go to its organiser, whose contact is on the competition's page. For common questions, see the{" "}
        <AppLink href="/faqs" className="text-primary underline">
          FAQs
        </AppLink>
        .
      </p>
      <ContactForm key={report ?? ""} reported={report ?? null} />
    </div>
  );
}
