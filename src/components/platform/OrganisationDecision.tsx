import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { decideOrganisationFn } from "@/lib/platform/moderation.functions";
import type { OrganisationView } from "@/lib/platform/types";

export function OrganisationDecision({ organisation, onDone }: { organisation: Pick<OrganisationView, "id" | "name">; onDone: () => Promise<void> }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <ConfirmButton
        label="Verify"
        variant="default"
        destructive={false}
        title={`Verify ${organisation.name}?`}
        description="Do this only after checking that the organisation is real and that this person may act for it."
        confirmLabel="Verify"
        doneText={`${organisation.name} is verified.`}
        action={() => decideOrganisationFn({ data: { organisationId: organisation.id, verified: true, reason: "" } })}
        onDone={onDone}
      />
      <ConfirmButton
        label="Turn down"
        title={`Turn down ${organisation.name}?`}
        description="The owner gets an email with your reason and can fix the details and ask again."
        confirmLabel="Turn down"
        doneText={`${organisation.name} was turned down. The owner gets an email.`}
        reasonLabel="Reason, shown to the owner"
        action={(reason) => decideOrganisationFn({ data: { organisationId: organisation.id, verified: false, reason } })}
        onDone={onDone}
      />
    </div>
  );
}
