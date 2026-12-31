import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { demoLearners } from "@/lib/demo-learners";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useAdminSession } from "@/lib/admin-session";
import { courseHasEnrollments } from "@/lib/activity";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog, removeListing } from "@/lib/catalog-store";
import { courseMeta } from "@/lib/lms-store";

export const Route = createFileRoute("/admin/courses")({
  beforeLoad: () => requireAdminRoute("/admin/courses"),
  head: () => ({ meta: [{ title: "My Courses | IQmath Technologies" }] }),
  component: AdminCoursesPage,
});

function AdminCoursesPage() {
  const { admin } = useAdminSession();
  const { overrides, saveOverrides } = useCatalog();
  const { listUsers } = demoLearners;
  const courses = managedCatalog(overrides).filter((item) => {
    if (item.kind !== "course") return false;
    const meta = courseMeta(item.id);
    if (admin?.role === "super_admin") return true;
    return !meta.instructorId || meta.instructorId === admin?.id;
  });

  return (
    <AdminShell title="My Courses">
      <div className="mb-4">
        <Button asChild className="rounded-full">
          <AppLink href="/admin/create-course">Create Course</AppLink>
        </Button>
      </div>
      {courses.length === 0 ? (
        <p className="text-sm text-muted-foreground">No courses yet. Create a course to start building lessons.</p>
      ) : null}
      <ul className="space-y-3">
        {courses.map((course) => {
          const meta = courseMeta(course.id);
          const published = !overrides.hidden.includes(course.id) && meta.published;
          return (
            <li key={course.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
              <AppLink href={`/admin/course/${course.id}/builder`} className="inline-flex min-h-11 items-center font-semibold lg:min-h-0 text-navy">
                {course.title}
              </AppLink>
              <p className="mt-1 text-sm text-muted-foreground">
                {meta.courseType === "coding" ? `Coding, ${meta.language ?? "python"}` : "Standard"},{" "}
                {published ? "Published" : "Unpublished"}, ₹{course.priceInr}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <AppLink href={`/share/courses/${course.id}`}>View</AppLink>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/share/courses/${course.id}`;
                    void navigator.clipboard.writeText(shareUrl).then(
                      () => toast.success(published ? "Share link copied." : "Share link copied. The public page stays hidden until publish."),
                      () => toast.error("Could not copy the share link."),
                    );
                  }}
                >
                  Share
                </Button>
                <Button asChild variant="outline">
                  <AppLink href={`/admin/course/${course.id}/preview`}>Preview</AppLink>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (courseHasEnrollments(course.id, listUsers().map((user) => user.id))) {
                      toast.error("Failed to delete course. Ensure no students are enrolled.");
                      return;
                    }
                    saveOverrides(removeListing(overrides, course.id));
                    toast.success("Course deleted.");
                  }}
                >
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </AdminShell>
  );
}
