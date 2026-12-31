import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Notice, Problem } from "@/components/platform/Notice";
import { AccountPage, Panel } from "@/components/platform/PageShell";
import { missingOccupation, ProfileFields, readProfileDraft, toProfileDraft } from "@/components/platform/ProfileFields";
import { focusFirstProblem, useAction } from "@/components/platform/use-action";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { getProfileFn, saveProfileFn, setDeletionRequestFn } from "@/lib/platform/platform.functions";
import { useSession } from "@/lib/session";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/profile")({
  beforeLoad: requireAccount,
  loader: async () => loaded(await getProfileFn()),
  head: () => ({ meta: [{ title: pageTitle("Your profile") }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = Route.useLoaderData();
  const router = useRouter();
  const { refresh } = useSession();
  const { run, pending, problem, fields } = useAction();
  const [draft, setDraft] = useState(() => toProfileDraft(profile));
  const [missing, setMissing] = useState(false);

  const save = async () => {
    const input = readProfileDraft(draft);
    setMissing(!input);
    if (!input) {
      focusFirstProblem();
      return;
    }
    const result = await run(saveProfileFn({ data: input }));
    if (!result.ok) return;
    toast.success("Profile saved.");
    await Promise.all([refresh(), router.invalidate()]);
  };

  return (
    <AccountPage title="Your profile" intro={`Signed in as ${profile.email}`}>
      <VerifyEmailNotice next="/dashboard/profile" />
      <div className="max-w-[40rem] space-y-8 lg:space-y-12">
        <Panel>
          <form
            noValidate
            className="space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <p className="text-sm text-muted-foreground">
              These details fill in your registrations. Changing them here does not change what you already shared with an organiser.
            </p>
            <ProfileFields draft={draft} errors={missing ? missingOccupation : fields} onChange={setDraft} />
            <Problem message={problem} />
            <Button type="submit" size="xl" className="w-full sm:w-auto" pending={pending}>
              Save profile
            </Button>
          </form>
        </Panel>
        <Panel title="Delete your account">
          {profile.deletionRequested ? (
            <>
              <Notice tone="warn">You asked us to delete your account. Our team will do it and nothing more is needed from you.</Notice>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                pending={pending}
                onClick={() => {
                  void run(setDeletionRequestFn({ data: { requested: false } })).then((result) =>
                    result.ok ? router.invalidate() : undefined,
                  );
                }}
              >
                Keep my account
              </Button>
            </>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                We remove your profile and login. Results you took part in stay, without your name.
              </p>
              <ConfirmButton
                label="Ask for deletion"
                title="Ask us to delete your account?"
                description="Our team removes your profile, login and personal details. This cannot be undone once it is done. Until then you can change your mind here."
                confirmLabel="Ask for deletion"
                action={() => setDeletionRequestFn({ data: { requested: true } })}
                onDone={() => router.invalidate()}
              />
            </>
          )}
        </Panel>
      </div>
    </AccountPage>
  );
}
