import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AuthCard } from "@/components/app/AuthForm";
import { AppLink } from "@/components/common/AppLink";
import { Field } from "@/components/platform/Field";
import { Notice, Problem } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authProblem } from "@/lib/auth-client";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: pageTitle("Reset your password") }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async () => {
    setPending(true);
    setProblem(null);
    try {
      const { error } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reset-password" });
      setProblem(authProblem(error));
      setSent(!error);
    } catch {
      setProblem("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  };

  return (
    <AuthCard title="Reset your password" intro="Enter your account email and we will send a link to choose a new password.">
      {sent ? (
        // The same words whether or not the account exists, so nobody can test which emails are registered.
        <Notice tone="good">
          If {email.trim()} has an account, a link is on its way. It works for 30 minutes. Check your spam folder if you don't see it.
        </Notice>
      ) : (
        <form
          method="post"
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Field label="Email">
            {(control) => (
              <Input {...control} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            )}
          </Field>
          <Problem message={problem} />
          <Button type="submit" size="xl" className="w-full" disabled={pending}>
            {pending ? "Sending…" : "Send the link"}
          </Button>
        </form>
      )}
      <AppLink href="/login" className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-navy underline underline-offset-4">
        Back to log in
      </AppLink>
    </AuthCard>
  );
}
