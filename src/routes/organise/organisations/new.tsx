import { createFileRoute } from "@tanstack/react-router";

import { FormPage } from "@/components/common/FormPage";
import { OrganisationForm } from "@/components/platform/OrganisationForm";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { requireAccount } from "@/lib/platform/guards";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/organise/organisations/new")({
  beforeLoad: requireAccount,
  head: () => ({ meta: [{ title: pageTitle("Add an organisation") }] }),
  component: NewOrganisationPage,
});

function NewOrganisationPage() {
  return (
    <FormPage
      back={{ href: "/organise", label: "Organise" }}
      title="Add an organisation"
      intro="The college, company or club that hosts. Our team checks it once, together with your first competition."
    >
      <VerifyEmailNotice next="/organise/organisations/new" />
      <OrganisationForm organisation={null} />
    </FormPage>
  );
}
