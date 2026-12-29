import { ZodError } from "zod";

import type { ActionErrorCode, ActionResult, FieldErrors } from "@/lib/platform/types";

/** A problem the person can be told about. Anything else becomes a generic message. */
export class PlatformError extends Error {
  readonly code: ActionErrorCode;
  readonly fields: FieldErrors;

  constructor(code: ActionErrorCode, message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = "PlatformError";
    this.code = code;
    this.fields = fields;
  }
}

export function notFound(what: string) {
  return new PlatformError("not_found", `${what} was not found.`);
}

export function invalidFields(fields: FieldErrors, message = "Check the highlighted fields.") {
  return new PlatformError("invalid", message, fields);
}

export function fieldErrorsFrom(error: ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    fields[issue.path.map(String).join(".")] ??= issue.message;
  }
  return fields;
}

export async function runAction<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof PlatformError) {
      return { ok: false, code: error.code, message: error.message, fields: error.fields };
    }
    if (error instanceof ZodError) {
      return { ok: false, code: "invalid", message: "Check the highlighted fields.", fields: fieldErrorsFrom(error) };
    }
    console.error(error);
    return { ok: false, code: "failed", message: "Something went wrong. Please try again.", fields: {} };
  }
}

/** True for a unique-key clash, which drizzle wraps in its own error. */
export function isDuplicateKey(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === "ER_DUP_ENTRY") return true;
  return "cause" in error && isDuplicateKey(error.cause);
}
