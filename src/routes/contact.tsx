import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { ContactForm } from "@/components/common/ContactForm";
import { FormPage } from "@/components/common/FormPage";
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
    <FormPage
      title="Contact us"
      intro={
        <>
          Questions about one competition go to its organiser, whose contact is on the competition's page. For common questions, see the{" "}
          <AppLink href="/faqs" className="text-navy underline underline-offset-4">
            FAQs
          </AppLink>
          .
        </>
      }
    >
      <ContactForm key={report ?? ""} reported={report ?? null} />
    </FormPage>
  );
}
