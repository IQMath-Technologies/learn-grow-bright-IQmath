import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { CopyButton } from "@/components/platform/CopyButton";
import { Field } from "@/components/platform/Field";
import { Problem, StatusBadge } from "@/components/platform/Notice";
import { Panel } from "@/components/platform/PageShell";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteTeammateFn, removeTeammateFn, revokeInviteFn } from "@/lib/platform/platform.functions";
import type { EntryView } from "@/lib/platform/types";

export function TeamPanel({ entry }: { entry: EntryView }) {
  const router = useRouter();
  const { maxTeamSize } = entry.competition;
  const openToInvite = entry.isLeader && entry.canChangeTeam && entry.members.length < maxTeamSize;
  return (
    <Panel title={entry.teamName ? `Team ${entry.teamName}` : "Your team"}>
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">
        {entry.members.length} of {maxTeamSize} places taken
      </p>
      <ul className="divide-y divide-border">
        {entry.members.map((member) => (
          <li key={member.userId} className="flex min-h-12 items-center justify-between gap-2 py-1">
            <span className="min-w-0">
              {member.name}
              <span className="text-sm text-muted-foreground">
                {member.isYou && member.isLeader ? " (you, leader)" : member.isYou ? " (you)" : member.isLeader ? " (leader)" : ""}
              </span>
            </span>
            {entry.isLeader && entry.canChangeTeam && !member.isYou ? (
              <ConfirmButton
                label="Remove"
                variant="ghost"
                title={`Remove ${member.name}?`}
                description="They can join another team while registration is open. Your invitation link keeps working for anyone who has it."
                confirmLabel="Remove"
                doneText={`${member.name} is out of the team.`}
                action={() => removeTeammateFn({ data: { entryId: entry.id, userId: member.userId } })}
                onDone={() => router.invalidate()}
              />
            ) : null}
          </li>
        ))}
      </ul>
      {openToInvite ? <Invitations entry={entry} /> : null}
    </Panel>
  );
}

function Invitations({ entry }: { entry: EntryView }) {
  const router = useRouter();
  const { run, pending, problem, fields } = useAction();
  const [email, setEmail] = useState("");
  const shared = entry.invites.find((invite) => invite.email === null && invite.status === "pending");
  const sent = entry.invites.filter((invite) => invite.email !== null);

  const invite = async () => {
    const result = await run(inviteTeammateFn({ data: { entryId: entry.id, email: email.trim() } }));
    if (!result.ok) return;
    setEmail("");
    toast.success("Invitation sent.");
    await router.invalidate();
  };

  const revoke = async (inviteId: string) => {
    const result = await run(revokeInviteFn({ data: { entryId: entry.id, inviteId } }));
    if (result.ok) await router.invalidate();
  };

  return (
    <div className="mt-4 space-y-4 border-t border-border pt-4">
      {shared ? (
        <div>
          <h3 className="font-semibold text-navy">Invite with a link</h3>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">Anyone with this link can join until the team is full.</p>
          <Input readOnly value={shared.url} aria-label="Team invitation link" onFocus={(event) => event.target.select()} />
          <CopyButton text={shared.url} label="Copy link" className="mt-2 h-11 w-full lg:h-11" />
        </div>
      ) : null}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void invite();
        }}
      >
        <Field label="Or invite by email" error={fields["email"]}>
          {(control) => <Input {...control} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
        </Field>
        <Button type="submit" variant="outline" className="mt-2 h-11 w-full lg:h-11" pending={pending} disabled={!email.trim()}>
          Send invitation
        </Button>
      </form>
      <Problem message={fields["email"] ? null : problem} />
      {sent.length > 0 ? (
        <ul className="space-y-2 text-sm">
          {sent.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 break-all">{item.email}</span>
              <span className="flex items-center gap-1">
                <StatusBadge tone={item.status === "declined" ? "quiet" : "info"}>{item.status === "declined" ? "Declined" : "Invited"}</StatusBadge>
                {item.status === "pending" ? (
                  <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => void revoke(item.id)}>
                    Cancel
                  </Button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
