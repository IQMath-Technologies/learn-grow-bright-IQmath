import { useState } from "react";

import { Notice } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { authClient, authProblem } from "@/lib/auth-client";
import { useSession, verifiedPath } from "@/lib/session";

/** Sends another confirmation link to the signed-in person. */
export function ResendVerification({ next = null }: { next?: string | null }) {
  const { user } = useSession();
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  if (!user) return null;

  const send = async () => {
    setPending(true);
    try {
      const { error } = await authClient.sendVerificationEmail({ email: user.email, callbackURL: verifiedPath(next) });
      setAnswer(authProblem(error) ?? "Sent. Check your spam folder if you don't see it.");
    } catch {
      setAnswer("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" disabled={pending} onClick={() => void send()}>
        {pending ? "Sending…" : "Send the link again"}
      </Button>
      {answer ? <span role="status">{answer}</span> : null}
    </div>
  );
}

/** Shown wherever an unconfirmed email would stop the person later. */
export function VerifyEmailNotice({ next = null }: { next?: string | null }) {
  const { user } = useSession();
  if (!user || user.emailVerified) return null;
  return (
    <Notice tone="warn" className="mb-6">
      <p className="mb-2">
        Confirm your email address. We sent a link to <strong>{user.email}</strong>. You need it before you can enter or host a competition.
      </p>
      <ResendVerification next={next} />
    </Notice>
  );
}
