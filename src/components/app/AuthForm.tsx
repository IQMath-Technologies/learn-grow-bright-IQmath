import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Field } from "@/components/platform/Field";
import { Problem } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/** The card every login-related page sits in. */
export function AuthCard({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="container-page flex min-h-[70dvh] items-start justify-center py-8 sm:items-center sm:py-12">
      <div className="w-full max-w-md sm:rounded-3xl sm:border sm:border-border sm:bg-card sm:p-8">
        <h1 className="text-3xl font-semibold text-balance text-navy">{title}</h1>
        {intro ? <p className="mt-2 text-pretty text-muted-foreground">{intro}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        className="absolute top-1/2 right-0 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground"
        aria-label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown((value) => !value)}
      >
        {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string | null }) {
  const { ready, user, login, signup } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const signingUp = mode === "signup";
  const otherPage = `${signingUp ? "/login" : "/signup"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  // Covers someone who just logged in here and someone who opens this page while logged in.
  useEffect(() => {
    if (ready && user) void navigate({ href: next ?? "/dashboard", replace: true });
  }, [navigate, next, ready, user]);

  const submit = async () => {
    setPending(true);
    setError(null);
    try {
      setError(
        signingUp
          ? await signup(name.trim(), email.trim(), password, next)
          : await login(email.trim(), password, remember),
      );
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  };

  return (
    <AuthCard
      title={signingUp ? "Create your account" : "Log in"}
      intro={signingUp ? "One account to enter competitions and to host your own." : "Use the email and password you signed up with."}
    >
      <form
        // Without this, sending the form before the page is ready would put the password in the address bar.
        method="post"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {signingUp ? (
          <Field label="Full name">
            {(control) => (
              <Input {...control} name="name" autoComplete="name" maxLength={191} value={name} onChange={(event) => setName(event.target.value)} required />
            )}
          </Field>
        ) : null}
        <Field label="Email" hint={signingUp ? "We send a link here to confirm it is yours." : undefined}>
          {(control) => (
            <Input {...control} name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          )}
        </Field>
        <Field label="Password" hint={signingUp ? "At least 8 characters." : undefined}>
          {(control) => (
            <PasswordInput
              {...control}
              name="password"
              autoComplete={signingUp ? "new-password" : "current-password"}
              minLength={signingUp ? 8 : undefined}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          )}
        </Field>
        {signingUp ? (
          <p className="text-sm text-muted-foreground">
            By creating an account you agree to the{" "}
            <AppLink href="/terms" className="text-navy underline underline-offset-4">
              terms
            </AppLink>{" "}
            and the{" "}
            <AppLink href="/privacy" className="text-navy underline underline-offset-4">
              privacy notice
            </AppLink>
            .
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5 accent-primary" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              Keep me logged in
            </label>
            <AppLink href="/forgot-password" className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4">
              Forgot password?
            </AppLink>
          </div>
        )}
        <Problem message={error} />
        <Button type="submit" size="xl" className="w-full" disabled={!ready || pending || Boolean(user)}>
          {pending ? "Please wait…" : signingUp ? "Create account" : "Log in"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {signingUp ? "Already have an account?" : "New here?"}{" "}
        <AppLink href={otherPage} className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4">
          {signingUp ? "Log in" : "Create an account"}
        </AppLink>
      </p>
    </AuthCard>
  );
}
