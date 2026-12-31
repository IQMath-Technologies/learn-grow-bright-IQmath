import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/platform/Field";
import { Moment } from "@/components/platform/Moment";
import { Notice, Problem } from "@/components/platform/Notice";
import { Panel } from "@/components/platform/PageShell";
import { PlainText } from "@/components/platform/PlainText";
import { OutcomeBadge } from "@/components/platform/status";
import { SubmissionContent } from "@/components/platform/SubmissionContent";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitWorkFn } from "@/lib/platform/platform.functions";
import type { RoundProgress } from "@/lib/platform/types";

/** One round as a participant sees it: dates, instructions, their work and their result. */
export function RoundPanel({
  entryId,
  round,
  number,
  live,
  confirmed,
}: {
  entryId: string;
  round: RoundProgress;
  number: number;
  live: boolean;
  confirmed: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const canSubmit = live && round.kind === "submission" && round.canTakePart && round.timing === "open";

  return (
    <Panel title={round.title === `Round ${number}` ? round.title : `Round ${number}: ${round.title}`}>
      <div className="space-y-4">
        <p className="-mt-3 text-sm text-muted-foreground">
          {round.startsAt ? (
            <>
              {round.timing === "before" ? "Opens" : "Opened"} <Moment at={round.startsAt} />
            </>
          ) : null}
          {round.startsAt && round.endsAt ? <br /> : null}
          {round.endsAt ? (
            <>
              {round.timing === "after" ? "Closed" : "Closes"} <Moment at={round.endsAt} />
            </>
          ) : null}
        </p>
        {round.result ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-secondary px-4 py-3 text-sm">
            <OutcomeBadge outcome={round.result.outcome} />
            <span>
              Result published <Moment at={round.result.publishedAt} />
              {round.result.correctionReason ? `. Corrected: ${round.result.correctionReason}` : ""}
            </span>
          </div>
        ) : null}
        {round.instructions ? <PlainText text={round.instructions} className="max-w-[40rem]" /> : null}
        {round.externalUrl && round.canTakePart && round.timing !== "after" ? (
          <Button asChild variant="outline">
            <a href={round.externalUrl} target="_blank" rel="noopener noreferrer nofollow">
              Open the round's page
            </a>
          </Button>
        ) : null}

        {round.submission ? (
          <div className="border-t border-border pt-4">
            <h3 className="mb-2 font-semibold text-navy">Your submission</h3>
            <SubmissionContent submission={round.submission} />
          </div>
        ) : null}
        {canSubmit && round.submission && !editing ? (
          <Button type="button" variant="outline" onClick={() => setEditing(true)}>
            Change your submission
          </Button>
        ) : null}
        {canSubmit && (!round.submission || editing) ? <SubmissionForm entryId={entryId} round={round} /> : null}
        {round.kind === "submission" && !canSubmit && !round.submission && live && !round.result ? (
          <p className="text-sm text-muted-foreground">{waitingText(round, confirmed)}</p>
        ) : null}
      </div>
    </Panel>
  );
}

function waitingText(round: RoundProgress, confirmed: boolean) {
  if (!confirmed) return "You can submit once your team is complete.";
  if (round.timing === "after") return "This round closed without a submission from you.";
  if (!round.canTakePart) return "This opens for entries that get through the round before.";
  return "You can submit when this round opens.";
}

function SubmissionForm({ entryId, round }: { entryId: string; round: RoundProgress }) {
  const router = useRouter();
  const { run, pending, problem, fields } = useAction();
  const previous = round.submission;
  const [body, setBody] = useState(previous?.body ?? "");
  const [links, setLinks] = useState((previous?.links ?? []).join("\n"));
  const [file, setFile] = useState<File | null>(null);
  const [keepFile, setKeepFile] = useState(Boolean(previous?.file));
  const linkError = Object.entries(fields).find(([key]) => key.startsWith("links"))?.[1];

  const submit = async () => {
    const form = new FormData();
    const typedLinks = links.split("\n").map((link) => link.trim()).filter(Boolean);
    form.set("fields", JSON.stringify({ entryId, roundId: round.id, body, links: typedLinks, keepFile: keepFile && !file }));
    if (file) form.set("file", file);
    const result = await run(submitWorkFn({ data: form }));
    if (!result.ok) return;
    toast.success("Submission received.");
    await router.invalidate();
  };

  return (
    <form
      noValidate
      className="space-y-6 border-t border-border pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 className="font-semibold text-navy">{previous ? "Replace your submission" : "Submit your work"}</h3>
      <Field label="Description" error={fields["body"]}>
        {(control) => <Textarea {...control} rows={5} maxLength={10_000} value={body} onChange={(event) => setBody(event.target.value)} />}
      </Field>
      <Field label="Links" optional hint="One per line, up to 5. For example your repository, demo or video." error={linkError}>
        {(control) => <Textarea {...control} rows={3} value={links} onChange={(event) => setLinks(event.target.value)} />}
      </Field>
      {previous?.file ? (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={keepFile && !file} disabled={Boolean(file)} onChange={(event) => setKeepFile(event.target.checked)} />
          Keep the file {previous.file.name}
        </label>
      ) : null}
      <Field label={previous?.file ? "New file" : "File"} optional hint="PDF, PowerPoint, Word, ZIP, PNG or JPG, up to 10 MB." error={fields["file"]}>
        {(control) => (
          <Input
            {...control}
            type="file"
            accept=".pdf,.pptx,.docx,.zip,.png,.jpg,.jpeg"
            className="h-auto py-2"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        )}
      </Field>
      <Problem message={problem} />
      <Notice>Your whole team can change this until the round closes. Only the last version counts.</Notice>
      <Button type="submit" size="xl" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Sending…" : previous ? "Send the new version" : "Submit"}
      </Button>
    </form>
  );
}
