import { useCallback, useEffect, useState } from "react";
import type { z } from "zod";

function read<T>(key: string, shape: z.ZodType<T>): T | null {
  try {
    const kept = shape.safeParse(JSON.parse(sessionStorage.getItem(key) ?? "null"));
    return kept.success ? kept.data : null;
  } catch {
    return null;
  }
}

/**
 * Form answers that survive a reload or a trip to the login page. They stay in this browser tab only.
 * Put the person's id in `key`, so that nobody else who signs in on this tab sees them.
 */
export function useKeptDraft<T>(key: string, shape: z.ZodType<T>, start: () => T) {
  const [value, setValue] = useState(start);

  // Read after the first paint, because the server cannot see what this tab kept.
  useEffect(() => {
    const kept = read(key, shape);
    if (kept) setValue(kept);
  }, [key, shape]);

  const change = useCallback(
    (next: T) => {
      setValue(next);
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        // A full or blocked store only means the answers are not kept.
      }
    },
    [key],
  );

  const forget = useCallback(() => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Nothing was kept.
    }
  }, [key]);

  return [value, change, forget] as const;
}

const handOverKey = (form: string) => `iqmath.handover.${form}`;

/** Leaves the answers for the same form to pick up after the person has logged in on this tab. */
export function handOver(form: string, answers: unknown) {
  try {
    sessionStorage.setItem(handOverKey(form), JSON.stringify(answers));
  } catch {
    // A full or blocked store only means the answers are not kept.
  }
}

/** Picks up what `handOver` left, once: it is gone afterwards. */
export function takeOver<T>(form: string, shape: z.ZodType<T>): T | null {
  const answers = read(handOverKey(form), shape);
  if (answers) sessionStorage.removeItem(handOverKey(form));
  return answers;
}
