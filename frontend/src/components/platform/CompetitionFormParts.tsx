import { Plus, Trash2 } from "lucide-react";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { toast } from "sonner";

import { Field, selectClass } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fromLocalInput, toLocalInput } from "@/lib/platform/moments";
import { roundKindLabels, roundKinds, type FieldErrors, type Prize, type RoundInput } from "@/lib/platform/types";

interface CommonProps {
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  error: string | undefined;
  className?: string;
}

export function TextField({ value, max, rows, onChange, ...field }: CommonProps & { value: string; max: number; rows?: number; onChange: (value: string) => void }) {
  return (
    <Field {...field}>
      {(control) =>
        rows ? (
          <Textarea {...control} rows={rows} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} />
        ) : (
          <Input {...control} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} />
        )
      }
    </Field>
  );
}

export function NumberField({ value, onChange, ...field }: CommonProps & { value: number | null; onChange: (value: number | null) => void }) {
  return (
    <Field {...field}>
      {(control) => (
        <Input
          {...control}
          type="number"
          inputMode="numeric"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value === "" ? null : Math.trunc(Number(event.target.value)))}
        />
      )}
    </Field>
  );
}

/** Shows and reads a moment in this browser's time zone. */
export function DateTimeField({ value, onChange, ...field }: CommonProps & { value: string | null; onChange: (value: string | null) => void }) {
  return (
    <Field {...field}>
      {(control) => <Input {...control} type="datetime-local" value={toLocalInput(value)} onChange={(event) => onChange(fromLocalInput(event.target.value))} />}
    </Field>
  );
}

/** `key` keeps a round's fields together while it has no id yet. */
export type RoundDraft = RoundInput & { key: string };

export function RoundsEditor({ rounds, errors, onChange }: { rounds: RoundDraft[]; errors: FieldErrors; onChange: Dispatch<SetStateAction<RoundDraft[]>> }) {
  const change = (index: number, patch: Partial<RoundDraft>) => onChange(rounds.map((round, at) => (at === index ? { ...round, ...patch } : round)));
  const remove = (round: RoundDraft, index: number) => {
    onChange(rounds.filter((entry) => entry.key !== round.key));
    toast(`Round ${index + 1} removed.`, {
      // Puts it back among the rounds as they are by then, so nothing typed since is lost.
      action: { label: "Undo", onClick: () => onChange((current) => current.toSpliced(index, 0, round)) },
    });
  };
  return (
    <div className="space-y-5">
      {errors["rounds"] ? (
        <p className="text-sm text-destructive" role="alert">
          {errors["rounds"]}
        </p>
      ) : null}
      {rounds.map((round, index) => {
        const error = (name: string) => errors[`rounds.${index}.${name}`];
        return (
          <fieldset key={round.key} className="rounded-xl border border-border p-4">
            <legend className="px-1 font-semibold text-navy">Round {index + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" max={191} value={round.title} error={error("title")} onChange={(title) => change(index, { title })} />
              <Field label="How it runs" error={error("kind")}>
                {(control) => (
                  <select
                    {...control}
                    className={selectClass}
                    value={round.kind}
                    onChange={(event) => change(index, { kind: roundKinds.find((entry) => entry === event.target.value) ?? "submission" })}
                  >
                    {roundKinds.map((entry) => (
                      <option key={entry} value={entry}>
                        {roundKindLabels[entry]}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <DateTimeField label="Starts" value={round.startsAt} error={error("startsAt")} onChange={(startsAt) => change(index, { startsAt })} />
              <DateTimeField label="Ends" value={round.endsAt} error={error("endsAt")} onChange={(endsAt) => change(index, { endsAt })} />
              {round.kind === "external" ? (
                <TextField
                  label="Link to the round"
                  optional
                  hint="Only shown on the public page and to entries in this round."
                  max={512}
                  value={round.externalUrl}
                  error={error("externalUrl")}
                  onChange={(externalUrl) => change(index, { externalUrl: externalUrl.trim() })}
                  className="sm:col-span-2"
                />
              ) : null}
              <TextField
                label="Instructions"
                optional
                rows={3}
                max={5000}
                value={round.instructions}
                error={error("instructions")}
                onChange={(instructions) => change(index, { instructions })}
                className="sm:col-span-2"
              />
            </div>
            <Button type="button" variant="ghost" className="mt-2 text-destructive" onClick={() => remove(round, index)}>
              <Trash2 /> Remove round {index + 1}
            </Button>
          </fieldset>
        );
      })}
      {rounds.length < 15 ? (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange([
              ...rounds,
              { key: crypto.randomUUID(), title: "", kind: "submission", instructions: "", externalUrl: "", startsAt: null, endsAt: null },
            ])
          }
        >
          <Plus /> Add a round
        </Button>
      ) : null}
    </div>
  );
}

export function PrizesEditor({ prizes, errors, onChange }: { prizes: Prize[]; errors: FieldErrors; onChange: (prizes: Prize[]) => void }) {
  // Prizes have no ids, so keys are kept beside them to stop fields swapping when one is removed.
  const [keys, setKeys] = useState(() => prizes.map(() => crypto.randomUUID()));
  const change = (index: number, patch: Partial<Prize>) => onChange(prizes.map((prize, at) => (at === index ? { ...prize, ...patch } : prize)));
  return (
    <div className="space-y-4">
      {prizes.map((prize, index) => (
        <div key={keys[index]} className="grid gap-3 border-b border-border pb-4 sm:grid-cols-[14rem_minmax(0,1fr)_auto] sm:items-start">
          <TextField label="Place" max={100} value={prize.place} error={errors[`prizes.${index}.place`]} onChange={(place) => change(index, { place })} />
          <TextField label="Prize" max={300} value={prize.detail} error={errors[`prizes.${index}.detail`]} onChange={(detail) => change(index, { detail })} />
          <Button
            type="button"
            variant="ghost"
            className="text-destructive sm:mt-6"
            aria-label={`Remove prize ${index + 1}`}
            onClick={() => {
              setKeys(keys.filter((_, at) => at !== index));
              onChange(prizes.filter((_, at) => at !== index));
            }}
          >
            <Trash2 /> Remove
          </Button>
        </div>
      ))}
      {prizes.length < 20 ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setKeys([...keys, crypto.randomUUID()]);
            onChange([...prizes, { place: "", detail: "" }]);
          }}
        >
          <Plus /> Add a prize
        </Button>
      ) : null}
    </div>
  );
}
