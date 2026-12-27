import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { AdminShell } from "@/components/admin/AdminShell";
import { StaffAdmin } from "@/components/admin/StaffAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useAdminSession } from "@/lib/admin-session";
import { isPlanId, planLabel } from "@/lib/plans";
import { useSession, type PlanId, type UserProfile, type UserRole } from "@/lib/session";

export const Route = createFileRoute("/admin/users")({
  beforeLoad: () => requireAdminRoute("/admin/users"),
  head: () => ({ meta: [{ title: "Admin users | IQmath Technologies" }] }),
  component: AdminUsers,
});

function isRole(value: string): value is UserRole {
  return value === "student" || value === "mentor" || value === "organizer" || value === "admin";
}

function isPlan(value: string): value is PlanId {
  return isPlanId(value);
}

function AdminUsers() {
  const { admin } = useAdminSession();
  const canWrite = admin?.role === "super_admin";
  const { listUsers, adminUpdateUser, adminDeleteUser, adminCreateUser } = useSession();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [college, setCollege] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [plan, setPlan] = useState<PlanId>("free");

  useEffect(() => {
    setUsers(listUsers());
  }, [listUsers]);

  const visible = users.filter((entry) => {
    const q = query.trim().toLowerCase();
    return !q || [entry.name, entry.email, entry.role, entry.plan, entry.college, entry.handle].join(" ").toLowerCase().includes(q);
  });

  const refreshUsers = () => setUsers(listUsers());

  const updateUser = (entry: UserProfile, patch: Partial<Pick<UserProfile, "name" | "role" | "plan" | "college">>) => {
    const message = adminUpdateUser(entry.id, {
      name: patch.name ?? entry.name,
      role: patch.role ?? entry.role,
      plan: patch.plan ?? entry.plan,
      college: patch.college ?? entry.college,
    });
    if (message) toast.error(message);
    else refreshUsers();
  };

  return (
    <AdminShell title="Users">
      {canWrite ? <StaffAdmin /> : null}
      <h2 className="font-semibold text-navy">Learner accounts</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Learner accounts still live in this browser demo store until a later phase moves them to the database.
        {canWrite ? "" : " Support can view these records and cannot change them."}
      </p>
      {canWrite ? (
        <form
          className="mt-3 grid gap-2 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void adminCreateUser({ name, email, password, role, plan, college }).then((message) => {
              if (message) {
                toast.error(message);
                return;
              }
              toast.success("User created.");
              setName("");
              setEmail("");
              setPassword("");
              setCollege("");
              refreshUsers();
            });
          }}
        >
          <AdminField label="Name">
            <Input value={name} onChange={(event) => setName(event.target.value)} required />
          </AdminField>
          <AdminField label="Email">
            <Input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </AdminField>
          <AdminField label="Password">
            <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </AdminField>
          <AdminField label="College">
            <Input value={college} onChange={(event) => setCollege(event.target.value)} />
          </AdminField>
          <AdminField label="Role">
            <select
              className="h-11 w-full rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
              value={role}
              onChange={(event) => {
                if (isRole(event.target.value)) setRole(event.target.value);
              }}
            >
              <option value="student">student</option>
              <option value="mentor">mentor</option>
              <option value="organizer">organizer</option>
            </select>
          </AdminField>
          <AdminField label="Plan">
            <select
              className="h-11 w-full rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
              value={plan}
              onChange={(event) => {
                if (isPlan(event.target.value)) setPlan(event.target.value);
              }}
            >
              <option value="free">Base</option>
              <option value="pro">Pro</option>
              <option value="pro-plus">Premium</option>
            </select>
          </AdminField>
          <Button type="submit" className="sm:col-span-2">
            Create user
          </Button>
        </form>
      ) : null}
      <AdminField label="Search users" className="mt-4">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email or college" />
      </AdminField>
      <div className="mt-4 max-w-full overflow-x-auto rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Handle</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>College</TableHead>
              {canWrite ? <TableHead>Actions</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canWrite ? 7 : 6} className="text-muted-foreground">
                  No matching users.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    {canWrite ? (
                      <Input
                        defaultValue={entry.name}
                        aria-label={`Name for ${entry.email}`}
                        onBlur={(event) => updateUser(entry, { name: event.target.value })}
                      />
                    ) : (
                      entry.name
                    )}
                  </TableCell>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>/u/{entry.handle}</TableCell>
                  <TableCell>
                    {canWrite ? (
                      <select
                        className="h-11 min-w-28 rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
                        value={entry.role}
                        aria-label={`Role for ${entry.email}`}
                        onChange={(event) => {
                          if (!isRole(event.target.value)) return;
                          updateUser(entry, { role: event.target.value });
                        }}
                      >
                        <option value="student">student</option>
                        <option value="mentor">mentor</option>
                        <option value="organizer">organizer</option>
                      </select>
                    ) : (
                      entry.role
                    )}
                  </TableCell>
                  <TableCell>
                    {canWrite ? (
                      <select
                        className="h-11 min-w-28 rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
                        value={entry.plan}
                        aria-label={`Plan for ${entry.email}`}
                        onChange={(event) => {
                          if (!isPlan(event.target.value)) return;
                          updateUser(entry, { plan: event.target.value });
                        }}
                      >
                        <option value="free">Base</option>
                        <option value="pro">Pro</option>
                        <option value="pro-plus">Premium</option>
                      </select>
                    ) : (
                      planLabel(entry.plan)
                    )}
                  </TableCell>
                  <TableCell>
                    {canWrite ? (
                      <Input
                        defaultValue={entry.college}
                        placeholder="College"
                        aria-label={`College for ${entry.email}`}
                        onBlur={(event) => updateUser(entry, { college: event.target.value })}
                      />
                    ) : (
                      entry.college || "No college"
                    )}
                  </TableCell>
                  {canWrite ? (
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const message = adminDeleteUser(entry.id);
                          if (message) toast.error(message);
                          else {
                            toast.success("User removed.");
                            refreshUsers();
                          }
                        }}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  );
}
