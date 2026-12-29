import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Field } from "@/components/platform/Field";
import { Moment } from "@/components/platform/Moment";
import { Problem } from "@/components/platform/Notice";
import { missingOccupation, ProfileFields, readProfileDraft, toProfileDraft } from "@/components/platform/ProfileFields";
import { ShareConsent } from "@/components/platform/ShareConsent";
import { useAction } from "@/components/platform/use-action";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { teamSizeLabel } from "@/lib/platform/moments";
import { findMyEntryFn, getCompetitionFn, getProfileFn, registerFn } from "@/lib/platform/platform.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/competitions/$slug/register")({
  beforeLoad: requireAccount,
  loader: async ({ params }) => {
    const [found, entry, profile] = await Promise.all([
      getCompetitionFn({ data: { slug: params.slug } }),
      findMyEntryFn({ data: { slug: params.slug } }),
      getProfileFn(),
    ]);
    const { competition } = loaded(found);
    const entryId = loaded(entry);
    if (entryId) throw redirect({ to: "/dashboard/entries/$id", params: { id: entryId } });
    if (competition.phase !== "open") throw redirect({ to: "/competitions/$slug", params: { slug: params.slug } });
    return { competition, profile: loaded(profile) };
  },
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData ? `Register for ${loaderData.competition.title}` : "Register") }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const { competition, profile } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { run, pending, problem, fields } = useAction();
  const [draft, setDraft] = useState(() => toProfileDraft(profile));
  const [teamName, setTeamName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [blocked, setBlocked] = useState<Record<string, string>>({});
  const teamEvent = competition.maxTeamSize > 1;
  const errors = { ...fields, ...blocked };

  const submit = async () => {
    const input = readProfileDraft(draft);
    const problems = {
      ...(input ? {} : missingOccupation),
      ...(agreed ? {} : { agreed: "Agree to share these details to continue." }),
    };
    setBlocked(problems);
    if (!input || !agreed) return;
    const result = await run(registerFn({ data: { slug: competition.slug, teamName: teamName.trim(), agreed, profile: input } }));
    if (result.ok) await navigate({ to: "/dashboard/entries/$id", params: { id: result.data.entryId } });
  };

  return (
    <div className="container-page max-w-3xl py-6 lg:py-10">
      <AppLink href={`/competitions/${competition.slug}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
        ← {competition.title}
      </AppLink>
      <h1 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">Register</h1>
      <p className="mt-1 text-muted-foreground">
        {teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}
        {competition.registrationClosesAt ? (
          <>
            {" · "}Registration closes <Moment at={competition.registrationClosesAt} />
          </>
        ) : null}
      </p>
      <div className="mt-6">
        <VerifyEmailNotice next={`/competitions/${competition.slug}/register`} />
      </div>
      <form
        noValidate
        className="space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {teamEvent ? (
          <Field
            label="Team name"
            optional={competition.minTeamSize === 1}
            hint="Register first, then invite your teammates from your entry page. Joining someone's team? Use the link they send you instead."
            error={errors["teamName"]}
          >
            {(control) => <Input {...control} maxLength={100} value={teamName} onChange={(event) => setTeamName(event.target.value)} />}
          </Field>
        ) : null}
        <ProfileFields draft={draft} errors={errors} onChange={setDraft} />
        <ShareConsent organisation={competition.organisationName} agreed={agreed} error={errors["agreed"]} onChange={setAgreed} />
        <Problem message={problem} />
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
          {pending ? "Registering…" : "Register"}
        </Button>
      </form>
    </div>
  );
}
