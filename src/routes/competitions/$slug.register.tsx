import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { FormGroup } from "@/components/common/FormGroup";
import { FormPage } from "@/components/common/FormPage";
import { Field } from "@/components/platform/Field";
import { Moment } from "@/components/platform/Moment";
import { Problem } from "@/components/platform/Notice";
import { missingOccupation, profileDraftShape, ProfileFields, readProfileDraft, toProfileDraft } from "@/components/platform/ProfileFields";
import { ShareConsent } from "@/components/platform/ShareConsent";
import { focusFirstProblem, useAction } from "@/components/platform/use-action";
import { ResendVerification, VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { teamSizeLabel } from "@/lib/platform/moments";
import { findMyEntryFn, getCompetitionFn, getProfileFn, registerFn } from "@/lib/platform/platform.functions";
import { useSession } from "@/lib/session";
import { pageTitle } from "@/lib/site-config";
import { useKeptDraft } from "@/lib/use-kept-draft";

const answersShape = z.object({ draft: profileDraftShape, teamName: z.string() });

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
  const { user } = useSession();
  const [answers, setAnswers, forgetAnswers] = useKeptDraft(`iqmath.register.${user?.id ?? ""}.${competition.id}`, answersShape, () => ({
    draft: toProfileDraft(profile),
    teamName: "",
  }));
  const { draft, teamName } = answers;
  const [leaving, setLeaving] = useState(false);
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
    if (!input || !agreed) {
      focusFirstProblem();
      return;
    }
    const result = await run(registerFn({ data: { slug: competition.slug, teamName: teamName.trim(), agreed, profile: input } }));
    if (!result.ok) return;
    setLeaving(true);
    forgetAnswers();
    await navigate({ to: "/dashboard/entries/$id", params: { id: result.data.entryId }, state: { justRegistered: true } });
  };

  return (
    <FormPage
      back={{ href: `/competitions/${competition.slug}`, label: competition.title }}
      title="Register"
      intro={
        <>
          <p>{competition.title}, run by {competition.organisationName}.</p>
          <p className="mt-1">
            {teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}.
            {competition.registrationClosesAt ? (
              <>
                {" "}
                Registration closes <Moment at={competition.registrationClosesAt} />.
              </>
            ) : null}
          </p>
        </>
      }
    >
      <VerifyEmailNotice next={`/competitions/${competition.slug}/register`} />
      <form
        noValidate
        className="space-y-8 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {teamEvent ? (
          <FormGroup title="Your team" note="Register first, then invite your teammates from your entry page.">
            <Field
              label="Team name"
              optional={competition.minTeamSize === 1}
              hint="Joining someone's team? Use the link they send you instead."
              error={errors["teamName"]}
            >
              {(control) => <Input {...control} maxLength={100} value={teamName} onChange={(event) => setAnswers({ ...answers, teamName: event.target.value })} />}
            </Field>
          </FormGroup>
        ) : null}
        <FormGroup title="Your details">
          <ProfileFields draft={draft} errors={errors} onChange={(next) => setAnswers({ ...answers, draft: next })} />
        </FormGroup>
        <FormGroup title="What the organiser sees">
          <ShareConsent organisation={competition.organisationName} agreed={agreed} error={errors["agreed"]} onChange={setAgreed} />
        </FormGroup>
        <Problem message={problem} />
        {/* The answers stay here, so they can confirm in their inbox and come back to press Register. */}
        {problem && user && !user.emailVerified ? <ResendVerification next={`/competitions/${competition.slug}/register`} /> : null}
        <Button type="submit" size="xl" className="w-full" pending={pending || leaving}>
          Register
        </Button>
      </form>
    </FormPage>
  );
}
