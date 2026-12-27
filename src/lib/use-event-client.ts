import { useEffect, useState } from "react";

import { useCatalog } from "@/lib/catalog-context";
import { nowMs } from "@/lib/event-registration";

export function useEventClient() {
  const { ready } = useCatalog();
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!ready) return;
    setNow(nowMs());
  }, [ready]);

  return { ready, now, clockReady: now > 0 };
}
