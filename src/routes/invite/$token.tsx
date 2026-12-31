import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { FormGroup } from "@/components/common/FormGroup";
import { FormPage } from "@/components/common/FormPage";
import { AuthCard } from "@/components/app/AuthForm";
import { Notice, Problem } from "@/components/platform/Notice";
import { missingOccupation, ProfileFields, readProfileDraft, toProfileDraft } from "@/components/platform/ProfileFields";
import { ShareConsent } from "@/components/platform/ShareConsent";
import { focusFirstProblem, useAction } from "@/components/platform/use-action";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/auth-path";
import { loaded } from "@/lib/platform/guards";
import { acceptInviteFn, declineInviteFn, getInviteFn, getProfileFn } from "@/lib/platform/platform.functions";
import type { InviteView, ProfileView } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/invite/$token")({
  loader: async ({ params }) => {
    const [invite, profile] = await Promise.all([getInviteFn({ data: { token: params.token } }), getProfileFn()]);
    return { invite: loaded(invite), profile: profile.ok ? profile.data : null };
  },
  head: () => ({
    // The address is the invitation itself, so it is kept out of search engines and referrers.
    meta: [{ title: pageTitle("Team invitation") }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }],
  }),
  component: InvitePage,
});

function InvitePage() {
  const { invite, profile } = Route.useLoaderData();
  const { token } = Route.useParams();
  const router = useRouter();
  const { run, pending, problem } = useAction();
  const team = invite.teamName ?? `${invite.invitedBy}'s team`;
  const intro = `${invite.invitedBy} invited you to join ${team} in ${invite.competitionTitle}, run by ${invite.organisationName}.`;

  if (invite.problem) {
    return (
      <AuthCard title="You can't join this team" intro={intro}>
        <Notice tone="warn">{invite.problem}</Notice>
        <Button asChild variant="outline" className="mt-5">
          <AppLink href={`/competitions/${invite.competitionSlug}`}>See the competition</AppLink>
        </Button>
      </AuthCard>
    );
  }

  const decline = (
    <Button
      type="button"
      variant="ghost"
      disabled={pending}
      onClick={() => {
        void run(declineInviteFn({ data: { token } })).then((result) => (result.ok ? router.navigate({ to: "/" }) : undefined));
      }}
    >
      Decline
    </Button>
  );

  if (!profile) {
    return (
      <AuthCard title={`Join ${team}`} intro={intro}>
        <p className="text-sm">
          {invite.memberCount} of {invite.maxTeamSize} places taken.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild>
            <AppLink href={loginPath(`/invite/${token}`)}>Log in to join</AppLink>
          </Button>
          <Button asChild variant="outline">
            <AppLink href={`/signup?next=${encodeURIComponent(`/invite/${token}`)}`}>Create an account</AppLink>
          </Button>
          {decline}
        </div>
        <Problem message={problem} className="mt-4" />
      </AuthCard>
    );
  }

  return (
    <FormPage title={`Join ${team}`} intro={<p>{`${intro} ${invite.memberCount} of ${invite.maxTeamSize} places taken.`}</p>}>
      <VerifyEmailNotice next={`/invite/${token}`} />
      <JoinForm token={token} invite={invite} profile={profile} />
      <div className="mt-2 flex justify-center">{decline}</div>
      <Problem message={problem} className="mt-3" />
    </FormPage>
  );
}

function JoinForm({ token, invite, profile }: { token: string; invite: InviteView; profile: ProfileView }) {
  const router = useRouter();
  const { run, pending, problem, fields } = useAction();
  const [draft, setDraft] = useState(() => toProfileDraft(profile));
  const [leaving, setLeaving] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [blocked, setBlocked] = useState<Record<string, string>>({});
  const errors = { ...fields, ...blocked };

  const submit = async () => {
    const input = readProfileDraft(draft);
    setBlocked({
      ...(input ? {} : missingOccupation),
      ...(agreed ? {} : { agreed: "Agree to share these details to continue." }),
    });
    if (!input || !agreed) {
      focusFirstProblem();
      return;
    }
    const result = await run(acceptInviteFn({ data: { token, agreed, profile: input } }));
    if (!result.ok) return;
    setLeaving(true);
    await router.navigate({ to: "/dashboard/entries/$id", params: { id: result.data.entryId }, state: { justRegistered: true } });
  };

  return (
    <form
      noValidate
      className="space-y-8 rounded-2xl border border-border bg-card p-5 lg:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <FormGroup title="Your details">
        <ProfileFields draft={draft} errors={errors} onChange={setDraft} />
      </FormGroup>
      <FormGroup title="What the organiser sees">
        <ShareConsent organisation={invite.organisationName} agreed={agreed} error={errors["agreed"]} onChange={setAgreed} />
      </FormGroup>
      <Problem message={problem} />
      <Button type="submit" size="xl" className="w-full" pending={pending || leaving}>
        Join the team
      </Button>
    </form>
  );
}
