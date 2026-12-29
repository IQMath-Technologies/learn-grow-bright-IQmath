import { createFileRoute } from "@tanstack/react-router";

import { OrganisationForm } from "@/components/platform/OrganisationForm";
import { AccountPage } from "@/components/platform/PageShell";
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
    <AccountPage back={{ href: "/organise", label: "Organise" }} title="Add an organisation">
      <VerifyEmailNotice next="/organise/organisations/new" />
      <OrganisationForm organisation={null} />
    </AccountPage>
  );
}
