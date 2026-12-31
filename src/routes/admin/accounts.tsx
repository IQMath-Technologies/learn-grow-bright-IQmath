import { createFileRoute, useRouter } from "@tanstack/react-router";
import { z } from "zod";

import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Moment } from "@/components/platform/Moment";
import { StatusBadge } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useAdminSession } from "@/lib/admin-session";
import { loaded } from "@/lib/platform/guards";
import { deleteUserDataFn, searchUsersFn, setUserBlockFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/accounts")({
  validateSearch: z.object({ q: z.coerce.string().catch("").optional() }),
  beforeLoad: () => requireAdminRoute("/admin/accounts"),
  loaderDeps: ({ search }) => ({ query: (search.q ?? "").trim().slice(0, 100) }),
  loader: async ({ deps }) => ({ users: loaded(await searchUsersFn({ data: deps })), query: deps.query }),
  head: () => ({ meta: [{ title: pageTitle("Accounts") }] }),
  component: AccountsPage,
});

function AccountsPage() {
  const { users, query } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const { admin } = useAdminSession();

  return (
    <AdminShell title="Accounts">
      <form
        key={query}
        className="flex max-w-md gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const typed = new FormData(event.currentTarget).get("q");
          void navigate({ search: typeof typed === "string" && typed.trim() ? { q: typed.trim() } : {} });
        }}
      >
        <Input type="search" name="q" defaultValue={query} maxLength={100} className="bg-card" placeholder="Name or email" aria-label="Search accounts" />
        <Button type="submit">Search</Button>
      </form>
      <p className="mt-3 text-sm text-muted-foreground">
        {users.length === 100 ? "Showing the first 100. Search to narrow it down." : `${users.length} ${users.length === 1 ? "account" : "accounts"}`}
      </p>
      <ul className="mt-3 space-y-3">
        {users.map((user) => (
          <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
            <div className="min-w-0">
              <p className="font-semibold text-navy">{user.name}</p>
              <p className="text-sm wrap-anywhere text-muted-foreground">
                {user.email}, joined <Moment at={user.createdAt} dayOnly />
              </p>
              {user.blockedReason ? <p className="mt-1 text-sm">Blocked: {user.blockedReason}</p> : null}
              {user.deletionRequestedAt ? (
                <p className="mt-1 text-sm text-warn-ink">
                  Asked for deletion <Moment at={user.deletionRequestedAt} />
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {user.emailVerified ? null : <StatusBadge tone="quiet">Email not confirmed</StatusBadge>}
              {user.deletionRequestedAt && admin?.role === "super_admin" ? (
                <ConfirmButton
                  label="Delete account"
                  title={`Delete ${user.name}'s account?`}
                  description="Their login, profile and personal details are removed for good. Results they took part in stay without their name."
                  confirmLabel="Delete for good"
                  doneText="The account is deleted."
                  action={() => deleteUserDataFn({ data: { userId: user.id } })}
                  onDone={() => router.invalidate()}
                />
              ) : null}
              <ConfirmButton
                label={user.blockedReason ? "Unblock" : "Block"}
                destructive={!user.blockedReason}
                title={`${user.blockedReason ? "Unblock" : "Block"} ${user.name}?`}
                description={user.blockedReason ? "They can log in again." : "They are logged out everywhere and cannot log in. Their competitions and entries stay as they are."}
                confirmLabel={user.blockedReason ? "Unblock" : "Block"}
                doneText={user.blockedReason ? `${user.name} can log in again.` : `${user.name} is blocked.`}
                reasonLabel="Reason, kept on record"
                action={(reason) => setUserBlockFn({ data: { userId: user.id, blocked: !user.blockedReason, reason } })}
                onDone={() => router.invalidate()}
              />
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
