import { notFound, redirect } from "@tanstack/react-router";

import { getViewerFn } from "@/lib/platform/platform.functions";
import type { ActionResult } from "@/lib/platform/types";

/** For `beforeLoad` on pages that need an account. The server functions check again by themselves. */
export async function requireAccount({ location }: { location: { href: string } }) {
  const viewer = await getViewerFn();
  if (!viewer) throw redirect({ to: "/login", search: { next: location.href } });
  return { viewer };
}

/** For loaders: the data, the not-found page, or the error page. */
export function loaded<T>(result: ActionResult<T>): T {
  if (result.ok) return result.data;
  if (result.code === "not_found") throw notFound();
  if (result.code === "signed_out") throw redirect({ to: "/login" });
  throw new Error(result.message);
}
