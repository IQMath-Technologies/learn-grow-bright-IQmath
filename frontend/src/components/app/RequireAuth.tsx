import { useEffect, type ReactNode } from "react";

import { TextPlaceholder } from "@/components/common/Placeholders";
import { loginPath } from "@/lib/auth-path";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, user } = useSession();
  const pushPath = usePushPath();

  useEffect(() => {
    if (!ready || user) return;
    const next = `${window.location.pathname}${window.location.search}`;
    pushPath(loginPath(next));
  }, [pushPath, ready, user]);

  if (!ready || !user) return <TextPlaceholder />;
  return children;
}
