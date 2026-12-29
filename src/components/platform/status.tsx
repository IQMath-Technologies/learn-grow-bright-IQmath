import { StatusBadge, type BadgeTone } from "@/components/platform/Notice";
import {
  competitionPhaseLabels,
  competitionStatusLabels,
  organisationStatusLabels,
  outcomeLabels,
  type CompetitionPhase,
  type CompetitionStatus,
  type OrganisationStatus,
  type Outcome,
} from "@/lib/platform/types";

const phaseTones: Record<CompetitionPhase, BadgeTone> = {
  opening_soon: "info",
  open: "good",
  closed: "quiet",
  ended: "quiet",
  cancelled: "bad",
};

const statusTones: Record<CompetitionStatus, BadgeTone> = {
  draft: "quiet",
  in_review: "warn",
  published: "good",
  cancelled: "bad",
  removed: "bad",
};

const organisationTones: Record<OrganisationStatus, BadgeTone> = { pending: "warn", verified: "good", rejected: "bad" };
const outcomeTones: Record<Outcome, BadgeTone> = { through: "good", winner: "good", runner_up: "info", out: "quiet" };

export function PhaseBadge({ phase }: { phase: CompetitionPhase }) {
  return <StatusBadge tone={phaseTones[phase]}>{competitionPhaseLabels[phase]}</StatusBadge>;
}

export function ListingBadge({ status }: { status: CompetitionStatus }) {
  return <StatusBadge tone={statusTones[status]}>{competitionStatusLabels[status]}</StatusBadge>;
}

export function OrganisationBadge({ status }: { status: OrganisationStatus }) {
  return <StatusBadge tone={organisationTones[status]}>{organisationStatusLabels[status]}</StatusBadge>;
}

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  return <StatusBadge tone={outcomeTones[outcome]}>{outcomeLabels[outcome]}</StatusBadge>;
}
