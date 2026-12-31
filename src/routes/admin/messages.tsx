import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { AdminShell } from "@/components/admin/AdminShell";
import { demoLearners } from "@/lib/demo-learners";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requireAdminRoute } from "@/lib/admin-guard";
import { notifyUsers, readStoredActivity } from "@/lib/activity";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";

export const Route = createFileRoute("/admin/messages")({
  beforeLoad: () => requireAdminRoute("/admin/messages"),
  head: () => ({ meta: [{ title: "Messages | IQmath Technologies" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  const { listUsers } = demoLearners;
  const { overrides } = useCatalog();
  const courses = managedCatalog(overrides).filter((item) => item.kind === "course");
  const students = listUsers().filter((entry) => entry.role === "student");
  const [target, setTarget] = useState<"all" | "course" | "student">("all");
  const [targetId, setTargetId] = useState("");
  const [message, setMessage] = useState("");

  return (
    <AdminShell title="Messages">
      <form
        className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!message.trim()) {
            toast.error("Enter a message.");
            return;
          }
          let ids = students.map((entry) => entry.id);
          if (target === "student") ids = ids.filter((id) => id === targetId);
          if (target === "course") {
            ids = students.filter((entry) => readStoredActivity(entry.id).enrolled.includes(targetId)).map((entry) => entry.id);
          }
          if (ids.length === 0) {
            toast.error("No matching students.");
            return;
          }
          notifyUsers(ids, message.trim());
          toast.success(`Sent to ${ids.length} students.`);
          setMessage("");
        }}
      >
        <AdminField label="Send to">
          <select
            className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
            value={target}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || value === "course" || value === "student") setTarget(value);
            }}
          >
            <option value="all">All students</option>
            <option value="course">One course</option>
            <option value="student">One student</option>
          </select>
        </AdminField>
        {target === "course" ? (
          <AdminField label="Course">
            <select
              className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </AdminField>
        ) : null}
        {target === "student" ? (
          <AdminField label="Student">
            <select
              className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
            >
              <option value="">Select a student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}, {student.email}
                </option>
              ))}
            </select>
          </AdminField>
        ) : null}
        <AdminField label="Message">
          <Textarea value={message} onChange={(event) => setMessage(event.target.value)} required />
        </AdminField>
        <Button type="submit">Send</Button>
      </form>
    </AdminShell>
  );
}
