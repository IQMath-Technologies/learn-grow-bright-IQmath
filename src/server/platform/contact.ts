import type { Database } from "@/server/db";
import { contactMessages } from "@/server/platform-schema";
import { countAttempt } from "@/server/platform/limits";

export async function saveContactMessage(
  db: Database,
  ip: string,
  message: { name: string; email: string; topic: string; message: string },
) {
  await countAttempt(db, `contact:${ip.slice(0, 64)}`, { max: 5, windowMinutes: 60 });
  await db.insert(contactMessages).values({ id: crypto.randomUUID(), ...message, handledAt: null, createdAt: new Date() });
}
