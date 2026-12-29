import { eq } from "drizzle-orm";

import { occupations, type ProfileInput, type ProfileView } from "@/lib/platform/types";
import type { Database, Db } from "@/server/db";
import { userProfiles, users } from "@/server/platform-schema";
import { notFound } from "@/server/platform/errors";
import type { Viewer } from "@/server/platform/viewer";

export async function getProfile(db: Database, viewer: Viewer): Promise<ProfileView> {
  const [row] = await db
    .select({ user: users, profile: userProfiles })
    .from(users)
    .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .where(eq(users.id, viewer.id))
    .limit(1);
  if (!row) throw notFound("Your account");
  return {
    name: row.user.name,
    email: row.user.email,
    occupation: occupations.find((entry) => entry === row.profile?.occupation) ?? null,
    institution: row.profile?.institution ?? "",
    course: row.profile?.course ?? "",
    graduationYear: row.profile?.graduationYear ?? null,
    dateOfBirth: row.profile?.dateOfBirth ?? "",
    deletionRequested: row.user.deletionRequestedAt !== null,
  };
}

export async function saveProfile(db: Db, viewer: Viewer, input: ProfileInput) {
  const now = new Date();
  const columns = {
    occupation: input.occupation,
    institution: input.institution,
    course: input.course || null,
    graduationYear: input.graduationYear,
    dateOfBirth: input.dateOfBirth,
    updatedAt: now,
  };
  await db.update(users).set({ name: input.name, updatedAt: now }).where(eq(users.id, viewer.id));
  await db
    .insert(userProfiles)
    .values({ userId: viewer.id, ...columns })
    .onDuplicateKeyUpdate({ set: columns });
}

export async function setDeletionRequest(db: Database, viewer: Viewer, requested: boolean) {
  await db
    .update(users)
    .set({ deletionRequestedAt: requested ? new Date() : null, updatedAt: new Date() })
    .where(eq(users.id, viewer.id));
}
