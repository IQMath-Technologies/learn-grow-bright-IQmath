import { and, eq, inArray } from "drizzle-orm";

import type { Db } from "@/server/db";
import { adminUsers } from "@/server/schema";

/** The staff who may approve listings, so that a new one does not wait unseen. */
export async function reviewerEmails(db: Db) {
  const rows = await db
    .select({ email: adminUsers.email })
    .from(adminUsers)
    .where(and(eq(adminUsers.status, "active"), inArray(adminUsers.role, ["super_admin", "content_editor"])));
  return rows.map((row) => row.email);
}
