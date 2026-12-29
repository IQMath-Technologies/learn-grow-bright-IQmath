import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Field, selectClass } from "@/components/platform/Field";
import { Problem } from "@/components/platform/Notice";
import { Panel } from "@/components/platform/PageShell";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveOrganisationFn } from "@/lib/platform/platform.functions";
import { organisationTypeLabels, organisationTypes, type OrganisationInput, type OrganisationView } from "@/lib/platform/types";

const blank: OrganisationInput = { name: "", type: "college", website: "", description: "" };

export function OrganisationForm({ organisation }: { organisation: OrganisationView | null }) {
  const router = useRouter();
  const { run, pending, problem, fields } = useAction();
  const [draft, setDraft] = useState<OrganisationInput>(() =>
    organisation
      ? { name: organisation.name, type: organisation.type, website: organisation.website, description: organisation.description }
      : blank,
  );
  const set = (patch: Partial<OrganisationInput>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    const result = await run(saveOrganisationFn({ data: { organisationId: organisation?.id ?? null, organisation: draft } }));
    if (!result.ok) return;
    toast.success(organisation ? "Organisation saved." : "Organisation added.");
    await router.navigate({ to: organisation ? "/organise" : "/organise/competitions/new" });
  };

  return (
    <Panel className="max-w-2xl">
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field label="Name" hint="The official name people know." error={fields["name"]}>
          {(control) => <Input {...control} maxLength={191} value={draft.name} onChange={(event) => set({ name: event.target.value })} />}
        </Field>
        <Field label="Type" error={fields["type"]}>
          {(control) => (
            <select
              {...control}
              className={selectClass}
              value={draft.type}
              onChange={(event) => {
                const type = organisationTypes.find((entry) => entry === event.target.value);
                if (type) set({ type });
              }}
            >
              {organisationTypes.map((type) => (
                <option key={type} value={type}>
                  {organisationTypeLabels[type]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Website" optional hint="Helps us check the organisation faster. Starts with https://" error={fields["website"]}>
          {(control) => (
            <Input {...control} type="url" maxLength={512} value={draft.website} onChange={(event) => set({ website: event.target.value.trim() })} />
          )}
        </Field>
        <Field label="About" optional error={fields["description"]}>
          {(control) => (
            <Textarea {...control} rows={4} maxLength={2000} value={draft.description} onChange={(event) => set({ description: event.target.value })} />
          )}
        </Field>
        <Problem message={problem} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : organisation ? "Save" : "Add organisation"}
        </Button>
      </form>
    </Panel>
  );
}
