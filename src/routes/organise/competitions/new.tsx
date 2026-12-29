import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { Field, selectClass } from "@/components/platform/Field";
import { Problem } from "@/components/platform/Notice";
import { AccountPage, Panel } from "@/components/platform/PageShell";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { createCompetitionFn, listMyOrganisationsFn } from "@/lib/platform/platform.functions";
import { competitionKindLabels, competitionKinds, type CompetitionKind } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/organise/competitions/new")({
  beforeLoad: requireAccount,
  loader: async () => {
    const organisations = loaded(await listMyOrganisationsFn());
    if (organisations.length === 0) throw redirect({ to: "/organise/organisations/new" });
    return organisations;
  },
  head: () => ({ meta: [{ title: pageTitle("New competition") }] }),
  component: NewCompetitionPage,
});

function NewCompetitionPage() {
  const organisations = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { run, pending, problem, fields } = useAction();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CompetitionKind>("hackathon");
  const [organisationId, setOrganisationId] = useState(organisations[0]?.id ?? "");

  const create = async () => {
    const result = await run(createCompetitionFn({ data: { organisationId, title, kind } }));
    if (result.ok) await navigate({ to: "/organise/competitions/$id", params: { id: result.data.id } });
  };

  return (
    <AccountPage back={{ href: "/organise", label: "Organise" }} title="New competition" intro="This starts a private draft. Nobody sees it until you publish.">
      <Panel className="max-w-2xl">
        <form
          noValidate
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
        >
          <Field label="Title" error={fields["title"]}>
            {(control) => <Input {...control} maxLength={191} value={title} onChange={(event) => setTitle(event.target.value)} />}
          </Field>
          <Field label="Type" error={fields["kind"]}>
            {(control) => (
              <select
                {...control}
                className={selectClass}
                value={kind}
                onChange={(event) => setKind(competitionKinds.find((entry) => entry === event.target.value) ?? "other")}
              >
                {competitionKinds.map((entry) => (
                  <option key={entry} value={entry}>
                    {competitionKindLabels[entry]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {organisations.length > 1 ? (
            <Field label="Hosted by" error={fields["organisationId"]}>
              {(control) => (
                <select {...control} className={selectClass} value={organisationId} onChange={(event) => setOrganisationId(event.target.value)}>
                  {organisations.map((organisation) => (
                    <option key={organisation.id} value={organisation.id}>
                      {organisation.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          ) : null}
          <Problem message={problem} />
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create draft"}
          </Button>
        </form>
      </Panel>
    </AccountPage>
  );
}
