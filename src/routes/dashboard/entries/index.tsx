import { createFileRoute } from "@tanstack/react-router";

import { EntryList } from "@/components/platform/EntryList";
import { AccountPage } from "@/components/platform/PageShell";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyEntriesFn } from "@/lib/platform/platform.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/entries/")({
  beforeLoad: requireAccount,
  loader: async () => loaded(await listMyEntriesFn()),
  head: () => ({ meta: [{ title: pageTitle("My entries") }] }),
  component: MyEntriesPage,
});

function MyEntriesPage() {
  const entries = Route.useLoaderData();
  return (
    <AccountPage title="My entries" intro="The competitions you are in, with your team, deadlines and results.">
      <EntryList entries={entries} />
    </AccountPage>
  );
}
