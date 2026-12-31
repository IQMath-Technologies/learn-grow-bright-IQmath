import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminSessionFn, loginAdminFn } from "@/lib/admin.functions";
import { useAdminSession } from "@/lib/admin-session";
import { usePushPath } from "@/lib/nav";

export const Route = createFileRoute("/admin/login")({
  beforeLoad: async () => {
    const session = await getAdminSessionFn();
    return { admin: session };
  },
  head: () => ({ meta: [{ title: "Admin login | IQmath Technologies" }] }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const { admin, refresh } = useAdminSession();
  const pushPath = usePushPath();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (admin) pushPath("/admin");
  }, [admin, pushPath]);

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <form
        method="post"
        className="w-full max-w-md rounded-3xl border border-border bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          void loginAdminFn({ data: { email, password } }).then(async (result) => {
            setPending(false);
            if ("error" in result && result.error) {
              setError(result.error);
              return;
            }
            await refresh();
            pushPath("/admin");
          }).catch(() => {
            setPending(false);
            setError("Could not reach the server. Check your connection and try again.");
          });
        }}
      >
        <h1 className="text-3xl font-semibold text-balance text-navy">Admin login</h1>
        <p className="mt-2 text-muted-foreground">
          For platform staff only.
        </p>
        <label className="mt-6 block text-sm font-medium text-navy">
          Email
          <Input
            className="mt-1.5 font-normal"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="mt-5 block text-sm font-medium text-navy">
          Password
          <Input
            className="mt-1.5 font-normal"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <Button type="submit" size="xl" className="mt-6 w-full" disabled={pending}>
          {pending ? "Please wait…" : "Log in"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <AppLink href="/admin/reset" className="font-medium text-navy underline underline-offset-4">
            Reset admin password
          </AppLink>
        </p>
      </form>
    </div>
  );
}
