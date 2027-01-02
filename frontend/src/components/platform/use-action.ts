import { useRouter } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { z } from "zod";

import type { ActionResult, FieldErrors } from "@/lib/platform/types";

const issueList = z.array(z.object({ message: z.string(), path: z.array(z.union([z.string(), z.number()])).default([]) }));

/** Reads the list of problems a server function throws when its input does not fit the schema. */
export function fieldErrorsFromRejection(error: unknown): FieldErrors | null {
  if (!(error instanceof Error)) return null;
  try {
    const issues = issueList.safeParse(JSON.parse(error.message));
    if (!issues.success) return null;
    const fields: FieldErrors = {};
    for (const issue of issues.data) {
      // The form knows a field as `title`, whichever object it was sent inside.
      const name = issue.path.join(".").replace(/^(draft|profile|organisation)\./, "");
      fields[name] ??= issue.message;
    }
    return fields;
  } catch {
    return null;
  }
}

/** Takes the person to the first answer that needs fixing. */
export function focusFirstProblem() {
  requestAnimationFrame(() => {
    const first = document.querySelector<HTMLElement>("[aria-invalid='true']");
    // Centred, so the fixed bars at the top and bottom do not cover it.
    first?.scrollIntoView({ block: "center" });
    first?.focus({ preventScroll: true });
  });
}

/** Runs one server action at a time and keeps what the form needs to show about it. */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});

  const run = useCallback(
    async <T,>(work: Promise<ActionResult<T>>): Promise<ActionResult<T>> => {
      setPending(true);
      setProblem(null);
      setFields({});
      let result: ActionResult<T>;
      try {
        result = await work;
      } catch (error) {
        const invalid = fieldErrorsFromRejection(error);
        result = invalid
          ? { ok: false, code: "invalid", message: "Check the highlighted fields.", fields: invalid }
          : { ok: false, code: "failed", message: "Could not reach the server. Check your connection and try again.", fields: {} };
      }
      setPending(false);
      if (result.ok) return result;
      if (result.code === "signed_out") {
        await router.navigate({ to: "/login", search: { next: `${window.location.pathname}${window.location.search}` } });
        return result;
      }
      setProblem(result.message);
      setFields(result.fields);
      if (Object.keys(result.fields).length > 0) focusFirstProblem();
      return result;
    },
    [router],
  );

  return { run, pending, problem, fields };
}
