import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createStaffFn, listStaffFn, setStaffStatusFn } from "@/lib/admin.functions";
import { adminRoleLabel, isAdminRole, type AdminRole, type AdminStaffRecord } from "@/lib/admin-types";

export function StaffAdmin() {
  const [staff, setStaff] = useState<AdminStaffRecord[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>("content_editor");

  const reload = () => {
    void listStaffFn().then(setStaff).catch(() => setStaff([]));
  };

  useEffect(() => {
    reload();
  }, []);

  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold text-navy">Staff accounts</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Super Admin can create Content Editor and Support accounts. Passwords are stored hashed in the database.
      </p>
      <form
        className="mt-3 grid gap-2 rounded-2xl border border-border bg-card p-5 lg:p-6 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void createStaffFn({ data: { name, email, password, role } }).then((result) => {
            if ("error" in result && result.error) {
              toast.error(result.error);
              return;
            }
            toast.success("Staff account created.");
            setName("");
            setEmail("");
            setPassword("");
            reload();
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
          <Input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            required
          />
        </AdminField>
        <AdminField label="Role">
          <select
            className="h-11 w-full rounded-xl border border-input px-2 text-base lg:h-9 lg:text-sm"
            value={role}
            onChange={(event) => {
              if (isAdminRole(event.target.value)) setRole(event.target.value);
            }}
          >
            <option value="super_admin">Super Admin</option>
            <option value="content_editor">Content Editor</option>
            <option value="support">Support</option>
          </select>
        </AdminField>
        <Button type="submit" className="sm:col-span-2">
          Create staff account
        </Button>
      </form>
      <div className="mt-4 max-w-full overflow-x-auto rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last login</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">
                  No staff accounts yet.
                </TableCell>
              </TableRow>
            ) : (
              staff.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium text-navy">{entry.name}</TableCell>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>{adminRoleLabel(entry.role)}</TableCell>
                  <TableCell className="capitalize">{entry.status}</TableCell>
                  <TableCell>{entry.lastLoginAt ? entry.lastLoginAt.slice(0, 10) : "Never"}</TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const next = entry.status === "active" ? "suspended" : "active";
                        void setStaffStatusFn({ data: { id: entry.id, status: next } }).then((result) => {
                          if ("error" in result && result.error) {
                            toast.error(result.error);
                            return;
                          }
                          toast.success(next === "suspended" ? "Staff account suspended." : "Staff account restored.");
                          reload();
                        });
                      }}
                    >
                      {entry.status === "active" ? "Suspend" : "Restore"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
