import type { Db } from "@/server/db";
import { competitionLog } from "@/server/platform-schema";

export type Actor = { type: "user" | "admin"; id: string };

/** Records who changed a competition, its teams or its results. */
export async function logCompetition(db: Db, competitionId: string, actor: Actor, action: string, detail = "") {
  await db.insert(competitionLog).values({
    id: crypto.randomUUID(),
    competitionId,
    actorType: actor.type,
    actorId: actor.id,
    action,
    detail,
    createdAt: new Date(),
  });
}
