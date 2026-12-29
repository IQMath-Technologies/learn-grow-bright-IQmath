import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { AdminRole, AdminSessionUser } from "@/lib/admin-types";

// What platform staff can do. Each call checks the staff login and role on the server.

const id = z.string().min(1).max(64);
const reason = z.string().trim().max(1000, "Use at most 1000 characters.");

const reviewers: AdminRole[] = ["super_admin", "content_editor"];
const supporters: AdminRole[] = ["super_admin", "support"];

async function forStaff<T>(roles: AdminRole[], work: (db: import("@/server/db").Database, admin: AdminSessionUser) => Promise<T>) {
  const { PlatformError, runAction } = await import("@/server/platform/errors");
  return runAction(async () => {
    const { readAdminSession } = await import("@/server/admin-session");
    const { getDb } = await import("@/server/db");
    const { wakeMailer } = await import("@/server/platform/mailer");
    const admin = await readAdminSession();
    if (!admin) throw new PlatformError("forbidden", "Your staff login has ended. Log in again.");
    if (!roles.includes(admin.role)) throw new PlatformError("forbidden", "Your staff role does not allow this.");
    const result = await work(await getDb(), admin);
    wakeMailer();
    return result;
  });
}

export const getReviewQueueFn = createServerFn({ method: "GET" }).handler(async () => {
  const { reviewQueue } = await import("@/server/platform/moderation");
  return forStaff(reviewers, reviewQueue);
});

export const getCompetitionForReviewFn = createServerFn({ method: "GET" })
  .validator(z.object({ competitionId: id }))
  .handler(async ({ data }) => {
    const { getCompetitionForReview } = await import("@/server/platform/moderation");
    return forStaff(reviewers, (db) => getCompetitionForReview(db, data.competitionId));
  });

export const decideOrganisationFn = createServerFn({ method: "POST" })
  .validator(z.object({ organisationId: id, verified: z.boolean(), reason }))
  .handler(async ({ data }) => {
    const { decideOrganisation } = await import("@/server/platform/moderation");
    return forStaff(reviewers, (db, admin) => decideOrganisation(db, admin, data));
  });

export const decideCompetitionFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, approved: z.boolean(), reason }))
  .handler(async ({ data }) => {
    const { decideCompetition } = await import("@/server/platform/moderation");
    return forStaff(reviewers, (db, admin) => decideCompetition(db, admin, data));
  });

export const listAllCompetitionsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listAllCompetitions } = await import("@/server/platform/moderation");
  return forStaff(reviewers, listAllCompetitions);
});

export const setTakedownFn = createServerFn({ method: "POST" })
  .validator(z.object({ competitionId: id, removed: z.boolean(), reason }))
  .handler(async ({ data }) => {
    const { setTakedown } = await import("@/server/platform/moderation");
    return forStaff(reviewers, (db, admin) => setTakedown(db, admin, data));
  });

export const searchUsersFn = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string().trim().max(100) }))
  .handler(async ({ data }) => {
    const { searchUsers } = await import("@/server/platform/moderation");
    return forStaff(supporters, (db) => searchUsers(db, data.query));
  });

export const setUserBlockFn = createServerFn({ method: "POST" })
  .validator(z.object({ userId: id, blocked: z.boolean(), reason }))
  .handler(async ({ data }) => {
    const { setUserBlock } = await import("@/server/platform/moderation");
    return forStaff(supporters, (db, admin) => setUserBlock(db, admin, data));
  });

export const deleteUserDataFn = createServerFn({ method: "POST" })
  .validator(z.object({ userId: id }))
  .handler(async ({ data }) => {
    const { deleteUserData } = await import("@/server/platform/moderation");
    return forStaff(["super_admin"], (db, admin) => deleteUserData(db, admin, data.userId));
  });

export const listFailedEmailsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listFailedEmails } = await import("@/server/platform/moderation");
  return forStaff(supporters, listFailedEmails);
});

export const retryFailedEmailsFn = createServerFn({ method: "POST" }).handler(async () => {
  const { retryFailedEmails } = await import("@/server/platform/mailer");
  return forStaff(supporters, retryFailedEmails);
});

export const listContactMessagesFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listContactMessages } = await import("@/server/platform/moderation");
  return forStaff(supporters, listContactMessages);
});

export const setMessageHandledFn = createServerFn({ method: "POST" })
  .validator(z.object({ messageId: id, handled: z.boolean() }))
  .handler(async ({ data }) => {
    const { setMessageHandled } = await import("@/server/platform/moderation");
    return forStaff(supporters, (db) => setMessageHandled(db, data.messageId, data.handled));
  });
