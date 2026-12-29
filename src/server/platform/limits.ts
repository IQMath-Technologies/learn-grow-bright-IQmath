import { eq, sql } from "drizzle-orm";

import type { Database } from "@/server/db";
import { actionLimits } from "@/server/platform-schema";
import { PlatformError } from "@/server/platform/errors";

export interface Limit {
  max: number;
  windowMinutes: number;
}

/** Counts one attempt and refuses once `max` is passed within the window. */
export async function countAttempt(db: Database, bucket: string, limit: Limit) {
  const now = new Date();
  const windowEndsAt = new Date(now.getTime() + limit.windowMinutes * 60_000);
  // One statement, so simultaneous attempts cannot both read the old count. `hits` is set before
  // `window_ends_at` because MySQL applies these assignments in order.
  await db
    .insert(actionLimits)
    .values({ bucket, hits: 1, windowEndsAt })
    .onDuplicateKeyUpdate({
      set: {
        hits: sql`if(${actionLimits.windowEndsAt} <= ${now}, 1, ${actionLimits.hits} + 1)`,
        windowEndsAt: sql`if(${actionLimits.windowEndsAt} <= ${now}, ${windowEndsAt}, ${actionLimits.windowEndsAt})`,
      },
    });
  const [row] = await db.select().from(actionLimits).where(eq(actionLimits.bucket, bucket)).limit(1);
  if (row && row.hits > limit.max) {
    throw new PlatformError("too_many", "Too many attempts. Wait a while and try again.");
  }
}
