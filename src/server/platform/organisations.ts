import { and, asc, eq } from "drizzle-orm";

import {
  organisationTypes,
  type OrganisationInput,
  type OrganisationStatus,
  type OrganisationType,
  type OrganisationView,
} from "@/lib/platform/types";
import type { Database } from "@/server/db";
import { organisations } from "@/server/platform-schema";
import { notFound, PlatformError } from "@/server/platform/errors";
import type { Viewer } from "@/server/platform/viewer";

const MAX_PER_OWNER = 5;

type OrganisationRow = typeof organisations.$inferSelect;

function organisationType(value: string): OrganisationType {
  return organisationTypes.find((entry) => entry === value) ?? "other";
}

export function organisationStatus(value: string): OrganisationStatus {
  return value === "verified" || value === "rejected" ? value : "pending";
}

export function toOrganisationView(row: OrganisationRow): OrganisationView {
  return {
    id: row.id,
    name: row.name,
    type: organisationType(row.type),
    website: row.website ?? "",
    description: row.description,
    status: organisationStatus(row.status),
    statusReason: row.statusReason,
  };
}

export async function requireOwnOrganisation(db: Database, viewer: Viewer, organisationId: string) {
  const [row] = await db
    .select()
    .from(organisations)
    .where(and(eq(organisations.id, organisationId), eq(organisations.ownerUserId, viewer.id)))
    .limit(1);
  // The same answer whether it is missing or someone else's, so ids cannot be probed.
  if (!row) throw notFound("That organisation");
  return row;
}

export async function listMyOrganisations(db: Database, viewer: Viewer) {
  const rows = await db
    .select()
    .from(organisations)
    .where(eq(organisations.ownerUserId, viewer.id))
    .orderBy(asc(organisations.createdAt));
  return rows.map(toOrganisationView);
}

export async function createOrganisation(db: Database, viewer: Viewer, input: OrganisationInput) {
  if (!viewer.emailVerified) {
    throw new PlatformError("forbidden", "Confirm your email address before you create an organisation.");
  }
  const owned = await listMyOrganisations(db, viewer);
  if (owned.length >= MAX_PER_OWNER) {
    throw new PlatformError("conflict", `One account can own up to ${MAX_PER_OWNER} organisations.`);
  }
  const now = new Date();
  const id = crypto.randomUUID();
  await db.insert(organisations).values({
    id,
    ownerUserId: viewer.id,
    name: input.name,
    type: input.type,
    website: input.website || null,
    description: input.description,
    status: "pending",
    statusReason: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  });
  return { id };
}

export async function updateOrganisation(db: Database, viewer: Viewer, organisationId: string, input: OrganisationInput) {
  const row = await requireOwnOrganisation(db, viewer, organisationId);
  // A verified name must not be swapped for another one, and a rejected one asks for a new look.
  const needsReview = row.status === "rejected" || row.name !== input.name;
  await db
    .update(organisations)
    .set({
      name: input.name,
      type: input.type,
      website: input.website || null,
      description: input.description,
      ...(needsReview ? { status: "pending", statusReason: null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(organisations.id, row.id));
}
