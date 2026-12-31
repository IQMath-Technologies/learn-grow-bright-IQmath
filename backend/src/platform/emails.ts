import type { EmailContent } from "@/server/platform/mailer";
import { getAppUrl } from "@/server/env";
import { siteConfig } from "@/lib/site-config";

// Wording of every automatic email, in one place.

const link = (path: string) => `${getAppUrl()}${path}`;
const people = (count: number) => (count === 1 ? "1 more member" : `${count} more members`);

export function verifyEmail(name: string, url: string): EmailContent {
  return {
    template: "verify_email",
    subject: `Confirm your email for ${siteConfig.name}`,
    lines: [`Hi ${name},`, "Confirm this is your email address. You need this before you can enter a competition. The link works for 24 hours."],
    button: { label: "Confirm my email", url },
  };
}

export function resetPassword(name: string, url: string): EmailContent {
  return {
    template: "reset_password",
    subject: `Reset your ${siteConfig.name} password`,
    lines: [`Hi ${name},`, "Use this link to choose a new password. It works once, for 30 minutes. If you did not ask for it, ignore this email."],
    button: { label: "Choose a new password", url },
  };
}

export function listingApproved(title: string, slug: string): EmailContent {
  return {
    template: "listing_approved",
    subject: `${title} is live`,
    lines: [`${title} was approved and its page is now public.`],
    button: { label: "Open the page", url: link(`/competitions/${slug}`) },
  };
}

export function listingRejected(title: string, competitionId: string, reason: string): EmailContent {
  return {
    template: "listing_rejected",
    subject: `${title} needs changes`,
    lines: [`${title} was not approved yet.`, `Reason: ${reason}`, "It is back in your drafts. Make the changes and send it for review again."],
    button: { label: "Edit the competition", url: link(`/organise/competitions/${competitionId}`) },
  };
}

export function registrationReceived(title: string, entryId: string, membersNeeded: number): EmailContent {
  const confirmed = membersNeeded === 0;
  return {
    template: "registration_confirmed",
    subject: confirmed ? `You're registered for ${title}` : `Your team for ${title} is not complete yet`,
    lines: confirmed
      ? [`Your entry for ${title} is confirmed.`, "You can see the rounds, dates and your team from your entry page."]
      : [
          `Your team is saved, but it needs ${people(membersNeeded)} to be confirmed for ${title}.`,
          "Teams that are still incomplete when registration closes are not entered.",
        ],
    button: { label: "Open my entry", url: link(`/dashboard/entries/${entryId}`) },
  };
}

export function teamConfirmed(title: string, entryId: string): EmailContent {
  return {
    template: "team_confirmed",
    subject: `Your team is confirmed for ${title}`,
    lines: [`Your team now has enough members, so your entry for ${title} is confirmed.`],
    button: { label: "Open my entry", url: link(`/dashboard/entries/${entryId}`) },
  };
}

export function teamInvitation(input: { title: string; teamName: string; leader: string; url: string }): EmailContent {
  return {
    template: "team_invitation",
    subject: `${input.leader} invited you to a team for ${input.title}`,
    lines: [`${input.leader} invited you to join ${input.teamName} for ${input.title}.`, "You join only if you accept."],
    button: { label: "See the invitation", url: input.url },
  };
}

export function submissionReceived(title: string, round: string, entryId: string, receivedAt: Date): EmailContent {
  const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Kolkata" }).format(receivedAt);
  return {
    template: "submission_received",
    subject: `Submission received for ${title}`,
    lines: [`We received your team's submission for ${round} on ${time} IST.`, "You can replace it until the round closes."],
    button: { label: "Open my entry", url: link(`/dashboard/entries/${entryId}`) },
  };
}

export function resultsPublished(title: string, round: string, corrected: boolean): EmailContent {
  return {
    template: "results_published",
    subject: corrected ? `Corrected results for ${title}` : `Results are out for ${title}`,
    lines: [corrected ? `The results of ${round} were corrected.` : `The results of ${round} are published.`],
    button: { label: "See my result", url: link("/dashboard") },
  };
}

export function competitionChanged(title: string, slug: string, changes: string[]): EmailContent {
  return {
    template: "competition_changed",
    subject: `${title} has changed`,
    lines: [`The organiser changed: ${changes.join(", ")}.`, "Open the page to see the latest details."],
    button: { label: "See the details", url: link(`/competitions/${slug}`) },
  };
}

export function competitionCancelled(title: string, slug: string, reason: string): EmailContent {
  return {
    template: "competition_cancelled",
    subject: `${title} is cancelled`,
    lines: [`${title} was cancelled.`, `Reason: ${reason}`],
    button: { label: "See the page", url: link(`/competitions/${slug}`) },
  };
}

export function listingWaiting(title: string, organisation: string, competitionId: string): EmailContent {
  return {
    template: "listing_waiting",
    subject: `Waiting for review: ${title}`,
    lines: [`${organisation} sent ${title} for review.`, "It stays private until someone approves it."],
    button: { label: "Review the listing", url: link(`/admin/review/${competitionId}`) },
  };
}

export function organisationDecided(name: string, organisationId: string, rejectedBecause: string | null): EmailContent {
  return {
    template: rejectedBecause === null ? "organisation_verified" : "organisation_rejected",
    subject: rejectedBecause === null ? `${name} is verified` : `${name} could not be verified yet`,
    lines:
      rejectedBecause === null
        ? [`${name} is verified, so its competitions can be published once they are approved.`]
        : [`We could not verify ${name} yet.`, `Reason: ${rejectedBecause}`, "Correct the details and save them, and we will look again."],
    button:
      rejectedBecause === null
        ? { label: "Open my competitions", url: link("/organise") }
        : { label: "Correct the details", url: link(`/organise/organisations/${organisationId}`) },
  };
}

/** To the organiser and to everyone who registered. */
export function listingTakenDown(title: string, path: string, reason: string): EmailContent {
  return {
    template: "listing_taken_down",
    subject: `${title} was taken down`,
    lines: [`We took down ${title}. Registration and submissions are stopped.`, `Reason: ${reason}`],
    button: { label: "See the details", url: link(path) },
  };
}

export function listingRestored(title: string, slug: string): EmailContent {
  return {
    template: "listing_restored",
    subject: `${title} is back`,
    lines: [`${title} is public again. Check the page for its current dates.`],
    button: { label: "Open the page", url: link(`/competitions/${slug}`) },
  };
}

export function removedFromEntry(input: { title: string; slug: string; by: "leader" | "organiser"; reason: string | null }): EmailContent {
  return {
    template: "removed_from_entry",
    subject: `You were taken out of ${input.title}`,
    lines: [
      input.by === "leader" ? `The team leader took you out of the team for ${input.title}.` : `The organiser took you out of ${input.title}.`,
      ...(input.reason ? [`Reason: ${input.reason}`] : []),
    ],
    button: { label: "See the competition", url: link(`/competitions/${input.slug}`) },
  };
}

/** To the people left in a team that just fell below the smallest size. */
export function teamIncomplete(input: { title: string; entryId: string; membersNeeded: number; canStillInvite: boolean }): EmailContent {
  return {
    template: "team_incomplete",
    subject: `Your team for ${input.title} is no longer complete`,
    lines: [
      "Someone is no longer in your team.",
      input.canStillInvite
        ? `It needs ${people(input.membersNeeded)} before registration closes to stay in ${input.title}.`
        : `Registration has closed, so your team is out of ${input.title}. If this looks wrong, ask the organiser.`,
    ],
    button: { label: "Open my entry", url: link(`/dashboard/entries/${input.entryId}`) },
  };
}
