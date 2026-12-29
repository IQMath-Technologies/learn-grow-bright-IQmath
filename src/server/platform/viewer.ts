import { eq } from "drizzle-orm";
import { getRequest } from "@tanstack/react-start/server";

import { getAuth } from "@/server/auth";
import { getDb } from "@/server/db";
import { users } from "@/server/platform-schema";
import { PlatformError } from "@/server/platform/errors";

/** The signed-in person, always read from the session cookie and never from what the page sent. */
export interface Viewer {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export async function readViewer(): Promise<Viewer | null> {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: getRequest().headers });
  if (!session) return null;
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
  if (!user || user.blockedAt || user.deletedAt) return null;
  return { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified };
}

export async function requireViewer() {
  const viewer = await readViewer();
  if (!viewer) throw new PlatformError("signed_out", "Log in to continue.");
  return viewer;
}
