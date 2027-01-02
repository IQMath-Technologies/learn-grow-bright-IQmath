import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { DateTimeField, NumberField, PrizesEditor, RoundsEditor, TextField, type RoundDraft } from "@/components/platform/CompetitionFormParts";
import { Field, selectClass } from "@/components/platform/Field";
import { Notice, Problem } from "@/components/platform/Notice";
import { Panel } from "@/components/platform/PageShell";
import { UnsavedGuard } from "@/components/platform/UnsavedGuard";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { changeListingFn, saveCompetitionFn } from "@/lib/platform/platform.functions";
import {
  competitionDraftSchema,
  competitionKindLabels,
  competitionKinds,
  competitionModeLabels,
  competitionModes,
  eligibleOccupations,
  type CompetitionDraft,
  type CompetitionView,
  type EligibleOccupation,
} from "@/lib/platform/types";
import { siteConfig } from "@/lib/site-config";

const eligibleLabels: Record<EligibleOccupation, string> = {
  anyone: "Students and working professionals",
  student: "Students only",
  professional: "Working professionals only",
};

function toDraft(competition: CompetitionView): CompetitionDraft {
  return competitionDraftSchema.parse(competition);
}

function toRounds(competition: CompetitionView): RoundDraft[] {
  return competition.rounds.map(({ position: _, ...round }) => ({ ...round, key: round.id }));
}

/** Everything on a listing except its banner. Rendered only in the browser, because dates use its time zone. */
export function CompetitionForm({ competition }: { competition: CompetitionView }) {
  const router = useRouter();
  const { run, pending, problem, fields } = useAction();
  const [draft, setDraft] = useState(() => toDraft(competition));
  const [rounds, setRounds] = useState(() => toRounds(competition));
  const now = JSON.stringify([draft, rounds]);
  const [saved, setSaved] = useState(now);
  const [sending, setSending] = useState(false);
  const unsaved = now !== saved;
  const live = competition.status === "published";
  const set = (patch: Partial<CompetitionDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    const result = await run(
      saveCompetitionFn({ data: { competitionId: competition.id, draft, rounds: rounds.map(({ key: _, ...round }) => round) } }),
    );
    if (!result.ok) return false;
    setSaved(now);
    return result.data;
  };

  const saveOnly = async () => {
    const done = await save();
    if (!done) return;
    const { notified } = done;
    toast.success(notified > 0 ? `Saved. ${notified} participants will get an email about the change.` : "Saved.");
    await router.invalidate();
  };

  const sendForReview = async () => {
    setSending(true);
    await saveAndSend();
    setSending(false);
  };

  const saveAndSend = async () => {
    if (!(await save())) return;
    const sent = await run(changeListingFn({ data: { competitionId: competition.id, action: "send_for_review" } }));
    // Also after a refusal: new rounds have ids now, and saving again must not add them twice.
    if (sent.ok) {
      await router.navigate({ to: "/organise/competitions/$id", params: { id: competition.id }, state: { justSentForReview: true } });
      await router.invalidate();
    }
  };

  return (
    <form
      noValidate
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void saveOnly();
      }}
    >
      {live ? (
        <Notice tone="warn">This competition is public. Everyone who registered gets an email when you change dates, eligibility, venue, prizes or rounds.</Notice>
      ) : null}

      <Panel title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Title" max={191} value={draft.title} error={fields["title"]} onChange={(title) => set({ title })} className="sm:col-span-2" />
          <TextField
            label="Summary"
            hint="One line for the list and for shared links."
            max={300}
            value={draft.summary}
            error={fields["summary"]}
            onChange={(summary) => set({ summary })}
            className="sm:col-span-2"
          />
          <Field label="Type" error={fields["kind"]}>
            {(control) => (
              <select
                {...control}
                className={selectClass}
                value={draft.kind}
                onChange={(event) => set({ kind: competitionKinds.find((entry) => entry === event.target.value) ?? "other" })}
              >
                {competitionKinds.map((entry) => (
                  <option key={entry} value={entry}>
                    {competitionKindLabels[entry]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Held" error={fields["mode"]}>
            {(control) => (
              <select
                {...control}
                className={selectClass}
                value={draft.mode}
                onChange={(event) => set({ mode: competitionModes.find((entry) => entry === event.target.value) ?? "online" })}
              >
                {competitionModes.map((entry) => (
                  <option key={entry} value={entry}>
                    {competitionModeLabels[entry]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {draft.mode === "online" ? null : (
            <TextField label="Venue" max={255} value={draft.venue} error={fields["venue"]} onChange={(venue) => set({ venue })} className="sm:col-span-2" />
          )}
          <TextField
            label="Description"
            hint="What it is about, what people will do and why they should join."
            rows={8}
            max={20_000}
            value={draft.description}
            error={fields["description"]}
            onChange={(description) => set({ description })}
            className="sm:col-span-2"
          />
          <TextField label="Rules" optional rows={5} max={10_000} value={draft.rules} error={fields["rules"]} onChange={(rules) => set({ rules })} className="sm:col-span-2" />
        </div>
      </Panel>

      <Panel title="Dates">
        <div className="grid gap-5 sm:grid-cols-2">
          <DateTimeField label="Registration opens" value={draft.registrationOpensAt} error={fields["registrationOpensAt"]} onChange={(registrationOpensAt) => set({ registrationOpensAt })} />
          <DateTimeField label="Registration closes" value={draft.registrationClosesAt} error={fields["registrationClosesAt"]} onChange={(registrationClosesAt) => set({ registrationClosesAt })} />
          <DateTimeField label="Competition starts" value={draft.startsAt} error={fields["startsAt"]} onChange={(startsAt) => set({ startsAt })} />
          <DateTimeField label="Competition ends" value={draft.endsAt} error={fields["endsAt"]} onChange={(endsAt) => set({ endsAt })} />
        </div>
      </Panel>

      <Panel title="Who can enter">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Open to" hint={`Everyone must be ${siteConfig.minimumAge} or older.`} error={fields["eligibleOccupation"]} className="sm:col-span-2">
            {(control) => (
              <select
                {...control}
                className={selectClass}
                value={draft.eligibleOccupation}
                onChange={(event) => set({ eligibleOccupation: eligibleOccupations.find((entry) => entry === event.target.value) ?? "anyone" })}
              >
                {eligibleOccupations.map((entry) => (
                  <option key={entry} value={entry}>
                    {eligibleLabels[entry]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <NumberField label="Earliest graduation year" optional value={draft.minGraduationYear} error={fields["minGraduationYear"]} onChange={(minGraduationYear) => set({ minGraduationYear })} />
          <NumberField label="Latest graduation year" optional value={draft.maxGraduationYear} error={fields["maxGraduationYear"]} onChange={(maxGraduationYear) => set({ maxGraduationYear })} />
          <NumberField label="Smallest team" hint="1 lets people enter alone." value={draft.minTeamSize} error={fields["minTeamSize"]} onChange={(value) => set({ minTeamSize: value ?? 0 })} />
          <NumberField label="Largest team" hint="1 means no teams." value={draft.maxTeamSize} error={fields["maxTeamSize"]} onChange={(value) => set({ maxTeamSize: value ?? 0 })} />
          <TextField
            label="Anything else about eligibility"
            optional
            hint="Shown on the page. You check it yourself."
            rows={2}
            max={1000}
            value={draft.eligibilityNote}
            error={fields["eligibilityNote"]}
            onChange={(eligibilityNote) => set({ eligibilityNote })}
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <Panel title="Rounds">
        <RoundsEditor rounds={rounds} errors={fields} onChange={setRounds} />
      </Panel>

      <Panel title="Prizes">
        <PrizesEditor prizes={draft.prizes} errors={fields} onChange={(prizes) => set({ prizes })} />
      </Panel>

      <Panel title="Contact for participants">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Name" max={191} value={draft.contactName} error={fields["contactName"]} onChange={(contactName) => set({ contactName })} />
          <TextField label="Email" max={255} value={draft.contactEmail} error={fields["contactEmail"]} onChange={(contactEmail) => set({ contactEmail })} />
          <TextField label="Phone" optional max={32} value={draft.contactPhone} error={fields["contactPhone"]} onChange={(contactPhone) => set({ contactPhone })} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">These are shown on the public page.</p>
      </Panel>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 rounded-2xl border border-border bg-card p-3 shadow-lift sm:p-4 lg:bottom-4">
        <UnsavedGuard unsaved={unsaved} />
        <Problem message={problem} className="mb-3" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" size="xl" variant={live ? "default" : "outline"} pending={pending && !sending} disabled={sending}>
            {live ? "Save changes" : "Save draft"}
          </Button>
          {live ? null : (
            <Button type="button" size="xl" pending={sending} disabled={pending && !sending} onClick={() => void sendForReview()}>
              Save and send for review
            </Button>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {unsaved ? "Not saved yet" : ""}
          </p>
        </div>
      </div>
    </form>
  );
}
