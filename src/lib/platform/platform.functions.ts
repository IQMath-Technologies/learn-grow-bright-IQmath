import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  competitionDraftSchema,
  competitionKinds,
  competitionModes,
  organisationSchema,
  outcomes,
  profileSchema,
  registrationSchema,
  roundListSchema,
  submissionLinksSchema,
} from "@/lib/platform/types";

// The calls pages can make. Each one takes the person from the login cookie; ids sent by the page
// only say what to act on, and the server code checks that this person may.

const id = z.string().min(1).max(64);
const reason = z.string().trim().min(3, "Give a short reason.").max(1000, "Use at most 1000 characters.");

/** Runs work for the signed-in person, then sends any emails it queued. */
async function forViewer<T>(
  work: (db: import("@/server/db").Database, viewer: import("@/server/platform/viewer").Viewer) => Promise<T>,
) {
  const { runAction } = await import("@/server/platform/errors");
  return runAction(async () => {
    const { requireViewer } = await import("@/server/platform/viewer");
    const { getDb } = await import("@/server/db");
    const { wakeMailer } = await import("@/server/platform/mailer");
    const viewer = await requireViewer();
    const result = await work(await getDb(), viewer);
    wakeMailer();
    return result;
  });
}

async function forAnyone<T>(work: (db: import("@/server/db").Database) => Promise<T>) {
  const { runAction } = await import("@/server/platform/errors");
  return runAction(async () => {
    const { getDb } = await import("@/server/db");
    return work(await getDb());
  });
}

// Accounts

export const getViewerFn = createServerFn({ method: "GET" }).handler(async () => {
  const { readViewer } = await import("@/server/platform/viewer");
  return readViewer();
});

export const getProfileFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getProfile } = await import("@/server/platform/profiles");
  return forViewer(getProfile);
});

export const saveProfileFn = createServerFn({ method: "POST" })
  .validator(profileSchema)
  .handler(async ({ data }) => {
    const { saveProfile } = await import("@/server/platform/profiles");
    return forViewer((db, viewer) => saveProfile(db, viewer, data));
  });

export const setDeletionRequestFn = createServerFn({ method: "POST" })
  .validator(z.object({ requested: z.boolean() }))
  .handler(async ({ data }) => {
    const { setDeletionRequest } = await import("@/server/platform/profiles");
    return forViewer((db, viewer) => setDeletionRequest(db, viewer, data.requested));
  });

// Public pages

export const listCompetitionsFn = createServerFn({ method: "GET" })
  .validator(
    z.object({
      query: z.string().trim().max(100),
      show: z.enum(["open", "closed", "all"]),
      kind: z.enum(competitionKinds).optional(),
      mode: z.enum(competitionModes).optional(),
      page: z.number().int().min(1).max(1000),
      pageSize: z.number().int().min(1).max(24),
    }),
  )
  .handler(async ({ data }) => {
    const { listPublicCompetitions } = await import("@/server/platform/competitions");
    return forAnyone((db) => listPublicCompetitions(db, data));
  });

export const getCompetitionFn = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(191) }))
  .handler(async ({ data }) => {
    const { getPublicCompetition } = await import("@/server/platform/competitions");
    const { getAppUrl } = await import("@/server/env");
    return forAnyone(async (db) => ({ competition: await getPublicCompetition(db, data.slug), siteUrl: getAppUrl() }));
  });

export const sendContactMessageFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().min(1, "Enter your name.").max(191),
      email: z.email("Enter a valid email address.").max(255),
      topic: z.string().trim().min(1).max(191),
      message: z.string().trim().min(1, "Write a message.").max(5000, "Use at most 5000 characters."),
    }),
  )
  .handler(async ({ data }) => {
    const { requestIp } = await import("@/server/env");
    const { saveContactMessage } = await import("@/server/platform/contact");
    return forAnyone((db) => saveContactMessage(db, requestIp(), data));
  });

// Entering

export const findMyEntryFn = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(191) }))
  .handler(async ({ data }) => {
    const { findMyEntryId } = await import("@/server/platform/dashboard");
    return forViewer((db, viewer) => findMyEntryId(db, viewer, data.slug));
  });

export const listMyEntriesFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listMyEntries } = await import("@/server/platform/dashboard");
  return forViewer(listMyEntries);
});

export const getMyEntryFn = createServerFn({ method: "GET" })
  .validator(z.object({ entryId: id }))
  .handler(async ({ data }) => {
    const { getMyEntry } = await import("@/server/platform/dashboard");
    return forViewer((db, viewer) => getMyEntry(db, viewer, data.entryId));
  });

export const registerFn = createServerFn({ method: "POST" })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    const { register } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => register(db, viewer, data));
  });

export const inviteTeammateFn = createServerFn({ method: "POST" })
  .validator(z.object({ entryId: id, email: z.email("Enter a valid email address.").max(255).toLowerCase() }))
  .handler(async ({ data }) => {
    const { inviteByEmail } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => inviteByEmail(db, viewer, data.entryId, data.email));
  });

export const revokeInviteFn = createServerFn({ method: "POST" })
  .validator(z.object({ entryId: id, inviteId: id }))
  .handler(async ({ data }) => {
    const { revokeInvite } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => revokeInvite(db, viewer, data.entryId, data.inviteId));
  });

export const removeTeammateFn = createServerFn({ method: "POST" })
  .validator(z.object({ entryId: id, userId: id }))
  .handler(async ({ data }) => {
    const { removeTeammate } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => removeTeammate(db, viewer, data.entryId, data.userId));
  });

export const leaveEntryFn = createServerFn({ method: "POST" })
  .validator(z.object({ entryId: id }))
  .handler(async ({ data }) => {
    const { leaveEntry } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => leaveEntry(db, viewer, data.entryId));
  });

export const getInviteFn = createServerFn({ method: "GET" })
  .validator(z.object({ token: id }))
  .handler(async ({ data }) => {
    const { getInvite } = await import("@/server/platform/entries");
    return forAnyone((db) => getInvite(db, data.token));
  });

export const acceptInviteFn = createServerFn({ method: "POST" })
  .validator(
    z.object({ token: id, agreed: z.literal(true, { message: "Agree to share these details to continue." }), profile: profileSchema }),
  )
  .handler(async ({ data }) => {
    const { acceptInvite } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => acceptInvite(db, viewer, data.token, data.profile));
  });

export const declineInviteFn = createServerFn({ method: "POST" })
  .validator(z.object({ token: id }))
  .handler(async ({ data }) => {
    const { declineInvite } = await import("@/server/platform/entries");
    return forAnyone((db) => declineInvite(db, data.token));
  });

const submissionFields = z.object({
  entryId: id,
  roundId: id,
  body: z.string().trim().max(10_000, "Use at most 10,000 characters."),
  links: submissionLinksSchema,
  keepFile: z.boolean(),
});

/** A form carries files, so its other fields arrive together as JSON under `fields`. */
function readForm(input: unknown) {
  if (!(input instanceof FormData)) throw new Error("Expected a form.");
  const fields = input.get("fields");
  const file = input.get("file");
  const parsed: unknown = typeof fields === "string" ? JSON.parse(fields) : null;
  return { fields: parsed, file: file instanceof File && file.size > 0 ? file : null };
}

export const submitWorkFn = createServerFn({ method: "POST" })
  .validator((input: FormData) => readForm(input))
  .handler(async ({ data }) => {
    const { submitWork } = await import("@/server/platform/submissions");
    return forViewer((db, viewer) => submitWork(db, viewer, { ...submissionFields.parse(data.fields), file: data.file }));
  });

// Organising

export const listMyOrganisationsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listMyOrganisations } = await import("@/server/platform/organisations");
  return forViewer(listMyOrganisations);
});

export const saveOrganisationFn = createServerFn({ method: "POST" })
  .validator(z.object({ organisationId: id.nullable(), organisation: organisationSchema }))
  .handler(async ({ data }) => {
    const { createOrganisation, updateOrganisation } = await import("@/server/platform/organisations");
    return forViewer(async (db, viewer) => {
      if (data.organisationId === null) return createOrganisation(db, viewer, data.organisation);
      await updateOrganisation(db, viewer, data.organisationId, data.organisation);
      return { id: data.organisationId };
    });
  });

export const listMyCompetitionsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listMyCompetitions } = await import("@/server/platform/competitions");
  return forViewer(listMyCompetitions);
});

export const getMyCompetitionFn = createServerFn({ method: "GET" })
  .validator(z.object({ competitionId: id }))
  .handler(async ({ data }) => {
    const { getMyCompetition } = await import("@/server/platform/competitions");
    return forViewer((db, viewer) => getMyCompetition(db, viewer, data.competitionId));
  });

export const createCompetitionFn = createServerFn({ method: "POST" })
  .validator(z.object({ organisationId: id, title: competitionDraftSchema.shape.title, kind: z.enum(competitionKinds) }))
  .handler(async ({ data }) => {
    const { createCompetition } = await import("@/server/platform/competitions");
    return forViewer((db, viewer) => createCompetition(db, viewer, data));
  });

export const saveCompetitionFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, draft: competitionDraftSchema, rounds: roundListSchema }))
  .handler(async ({ data }) => {
    const { saveCompetition } = await import("@/server/platform/competitions");
    return forViewer((db, viewer) => saveCompetition(db, viewer, data.competitionId, data));
  });

export const setBannerFn = createServerFn({ method: "POST" })
  .validator((input: FormData) => readForm(input))
  .handler(async ({ data }) => {
    const { setBanner } = await import("@/server/platform/banners");
    return forViewer((db, viewer) => setBanner(db, viewer, z.object({ competitionId: id }).parse(data.fields).competitionId, data.file));
  });

export const changeListingFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, action: z.enum(["send_for_review", "withdraw", "delete"]) }))
  .handler(async ({ data }) => {
    const { sendForReview, withdrawFromReview, deleteDraft } = await import("@/server/platform/competitions");
    const actions = { send_for_review: sendForReview, withdraw: withdrawFromReview, delete: deleteDraft };
    return forViewer((db, viewer) => actions[data.action](db, viewer, data.competitionId));
  });

export const cancelCompetitionFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, reason }))
  .handler(async ({ data }) => {
    const { cancelCompetition } = await import("@/server/platform/competitions");
    return forViewer((db, viewer) => cancelCompetition(db, viewer, data.competitionId, data.reason));
  });

export const listEntriesFn = createServerFn({ method: "GET" })
  .validator(z.object({ competitionId: id }))
  .handler(async ({ data }) => {
    const { listEntriesForOrganiser } = await import("@/server/platform/dashboard");
    return forViewer((db, viewer) => listEntriesForOrganiser(db, viewer, data.competitionId));
  });

export const organiserRemoveMemberFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, entryId: id, userId: id, reason }))
  .handler(async ({ data }) => {
    const { organiserRemoveMember } = await import("@/server/platform/entries");
    return forViewer((db, viewer) => organiserRemoveMember(db, viewer, data));
  });

export const getRoundDeskFn = createServerFn({ method: "GET" })
  .validator(z.object({ competitionId: id, roundId: id }))
  .handler(async ({ data }) => {
    const { getRoundDesk, resultHistory } = await import("@/server/platform/results");
    return forViewer(async (db, viewer) => ({
      desk: await getRoundDesk(db, viewer, data.competitionId, data.roundId),
      history: await resultHistory(db, viewer, data.competitionId, data.roundId),
    }));
  });

export const setOutcomesFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, roundId: id, entryIds: z.array(id).max(5000), outcome: z.enum(outcomes) }))
  .handler(async ({ data }) => {
    const { setOutcomes } = await import("@/server/platform/results");
    return forViewer((db, viewer) => setOutcomes(db, viewer, data));
  });

export const publishResultsFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, roundId: id, reason: z.string().trim().max(1000) }))
  .handler(async ({ data }) => {
    const { publishResults } = await import("@/server/platform/results");
    return forViewer((db, viewer) => publishResults(db, viewer, data));
  });
