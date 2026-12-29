import { createFileRoute, notFound } from "@tanstack/react-router";

import { Notice } from "@/components/platform/Notice";
import { OrganisationForm } from "@/components/platform/OrganisationForm";
import { AccountPage } from "@/components/platform/PageShell";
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
    <AccountPage back={{ href: "/organise", label: "Organise" }} title={organisation.name}>
      {organisation.status === "verified" ? (
        <Notice className="mb-6 max-w-2xl">Verified. If you change the name, our team checks the organisation again.</Notice>
      ) : null}
      {organisation.statusReason ? (
        <Notice tone="warn" className="mb-6 max-w-2xl">
          Not verified: {organisation.statusReason} Fix it here and save to ask for another check.
        </Notice>
      ) : null}
      <OrganisationForm organisation={organisation} />
    </AccountPage>
  );
}
