import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AuthCard, PasswordInput } from "@/components/app/AuthForm";
import { AppLink } from "@/components/common/AppLink";
import { Field } from "@/components/platform/Field";
import { Notice, Problem } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { authClient, authProblem } from "@/lib/auth-client";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search["token"] === "string" ? { token: search["token"] } : {}),
    ...(typeof search["error"] === "string" ? { error: search["error"] } : {}),
  }),
  head: () => ({ meta: [{ title: pageTitle("Choose a new password") }, { name: "referrer", content: "no-referrer" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token, error } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!token || error) {
    return (
      <AuthCard title="This link no longer works">
        <p className="text-muted-foreground">Reset links work once and for 30 minutes.</p>
        <Button asChild size="lg" className="mt-5 w-full">
          <AppLink href="/forgot-password">Get a new link</AppLink>
        </Button>
      </AuthCard>
    );
  }

  const submit = async () => {
    setPending(true);
    setProblem(null);
    try {
      const answer = await authClient.resetPassword({ newPassword: password, token });
      setProblem(authProblem(answer.error));
      setDone(!answer.error);
    } catch {
      setProblem("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  };

  return (
    <AuthCard title="Choose a new password">
      {done ? (
        <>
          <Notice tone="good">Your password is changed. You have been logged out everywhere.</Notice>
          <Button asChild size="lg" className="mt-5 w-full">
            <AppLink href="/login">Log in</AppLink>
          </Button>
        </>
      ) : (
        <form
          method="post"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Field label="New password" hint="At least 8 characters.">
            {(control) => (
              <PasswordInput
                {...control}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            )}
          </Field>
          <Problem message={problem} />
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
