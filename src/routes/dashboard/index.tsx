import { createFileRoute } from "@tanstack/react-router";

import { CategoryTiles } from "@/components/home/CategoryTiles";
import { AppLink } from "@/components/common/AppLink";
import { SectionHeading } from "@/components/common/SectionHeading";
import { EntryList } from "@/components/platform/EntryList";
import { AccountPage } from "@/components/platform/PageShell";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyEntriesFn } from "@/lib/platform/platform.functions";
import { useSession } from "@/lib/session";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: requireAccount,
  loader: async () => loaded(await listMyEntriesFn()),
  head: () => ({ meta: [{ title: pageTitle("Overview") }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const entries = Route.useLoaderData();
  const { user } = useSession();
  const firstName = user?.name.trim().split(/\s+/)[0];
  return (
    <AccountPage
      title={firstName ? `Hello, ${firstName}` : "Overview"}
      intro={
        entries.length === 0
          ? "Pick a place to start."
          : `You are in ${entries.length} ${entries.length === 1 ? "competition" : "competitions"}.`
      }
    >
      <VerifyEmailNotice />
      {entries.length === 0 ? (
        <>
          <CategoryTiles />
          <section className="mt-8 lg:mt-12">
            <SectionHeading title="My entries" />
            <EntryList entries={entries} />
          </section>
        </>
      ) : (
        <>
          <section>
            <SectionHeading
              title="My entries"
              action={
                <Button asChild variant="outline" className="h-11">
                  <AppLink href="/competitions">Find a competition</AppLink>
                </Button>
              }
            />
            <EntryList entries={entries} />
          </section>
          <section className="mt-8 lg:mt-12">
            <SectionHeading title="Everything else" />
            <div className="mt-4">
              <CategoryTiles />
            </div>
          </section>
        </>
      )}
    </AccountPage>
  );
}
