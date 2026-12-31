import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestAdminResetFn } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/reset/")({
  head: () => ({ meta: [{ title: "Reset admin password | IQmath Technologies" }] }),
  component: AdminResetRequestPage,
});

function AdminResetRequestPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [localResetPath, setLocalResetPath] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <form
        className="w-full max-w-md rounded-3xl border border-border bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setPending(true);
          void requestAdminResetFn({ data: { email } }).then((result) => {
            setPending(false);
            setMessage(result.message);
            setLocalResetPath(result.localResetPath);
          });
        }}
      >
        <h1 className="text-3xl font-semibold text-balance text-navy">Reset admin password</h1>
        <p className="mt-2 text-muted-foreground">
          If Brevo is connected, the reset link is emailed. In local development the link is also shown here when email is not configured.
        </p>
        <label className="mt-5 block text-sm font-medium text-navy">
          Email
          <Input
            className="mt-1.5 font-normal"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        {message ? <p className="mt-3 text-sm text-muted-foreground">{message}</p> : null}
        {localResetPath ? (
          <p className="mt-3 text-sm">
            Local reset link:{" "}
            <AppLink href={localResetPath} className="font-medium text-navy underline underline-offset-4">
              {localResetPath}
            </AppLink>
          </p>
        ) : null}
        <Button type="submit" size="xl" className="mt-6 w-full" disabled={pending}>
          {pending ? "Please wait…" : "Create reset link"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <AppLink href="/admin/login" className="font-medium text-navy underline underline-offset-4">
            Back to admin login
          </AppLink>
        </p>
      </form>
    </div>
  );
}
