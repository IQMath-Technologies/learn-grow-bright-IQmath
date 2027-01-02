import { createFileRoute, notFound } from "@tanstack/react-router";

import { FormPage } from "@/components/common/FormPage";
import { Notice } from "@/components/platform/Notice";
import { OrganisationForm } from "@/components/platform/OrganisationForm";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyOrganisationsFn } from "@/lib/platform/platform.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/organise/organisations/$id")({
  beforeLoad: requireAccount,
  loader: async ({ params }) => {
    const organisation = loaded(await listMyOrganisationsFn()).find((entry) => entry.id === params.id);
    if (!organisation) throw notFound();
    return organisation;
  },
  head: () => ({ meta: [{ title: pageTitle("Edit organisation") }] }),
  component: EditOrganisationPage,
});

function EditOrganisationPage() {
  const organisation = Route.useLoaderData();
  return (
    <FormPage
      back={{ href: "/organise", label: "Organise" }}
      title={organisation.name}
      intro="These details are shown with your competitions."
    >
      {organisation.status === "verified" ? (
        <Notice className="mb-6">Verified. If you change the name, our team checks the organisation again.</Notice>
      ) : null}
      {organisation.statusReason ? (
        <Notice tone="warn" className="mb-6">
          Not verified: {organisation.statusReason} Fix it here and save to ask for another check.
        </Notice>
      ) : null}
      <OrganisationForm organisation={organisation} />
    </FormPage>
  );
}
