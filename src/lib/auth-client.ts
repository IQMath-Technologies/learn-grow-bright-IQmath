import { createAuthClient } from "better-auth/client";

/** Talks to `/api/auth/*` on this site. */
export const authClient = createAuthClient();

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password do not match an account.",
  USER_ALREADY_EXISTS: "An account with this email already exists. Log in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with this email already exists. Log in instead.",
  INVALID_EMAIL: "Enter a valid email address.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for the password.",
  PASSWORD_TOO_LONG: "Use at most 128 characters for the password.",
  INVALID_TOKEN: "This link has expired or was already used. Ask for a new one.",
};

/** Turns an answer from the login service into a sentence for the person, or null when it worked. */
export function authProblem(error: { code?: string | undefined; message?: string | undefined; status: number } | null) {
  if (!error) return null;
  if (error.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  const known = error.code ? messages[error.code] : undefined;
  if (known) return known;
  // A 403 here is a blocked account, and the server's own sentence explains it.
  if (error.status === 403 && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
