import { createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { CodingCourseBuilder } from "@/components/admin/CodingCourseBuilder";
import { AppLink } from "@/components/common/AppLink";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";
import { syncedLessonsForCourse } from "@/lib/course-lessons";
import { courseMeta } from "@/lib/lms-store";

export const Route = createFileRoute("/admin/course/$id/preview")({
  beforeLoad: () => requireAdminRoute("/admin/course"),
  head: () => ({ meta: [{ title: "Course preview | IQmath Technologies" }] }),
  component: CoursePreviewPage,
});

function CoursePreviewPage() {
  const { id } = Route.useParams();
  const { overrides, content } = useCatalog();
  const item = managedCatalog(overrides).find((entry) => entry.id === id && entry.kind === "course");
  const meta = courseMeta(id);

  if (!item) {
    return (
      <AdminShell title="Course preview">
        <p className="text-sm text-muted-foreground">Course not found.</p>
      </AdminShell>
    );
  }

  if (meta.courseType === "coding") {
    return (
      <AdminShell title="Coding course manager">
        <CodingCourseBuilder courseId={item.id} />
      </AdminShell>
    );
  }

  const lessons = syncedLessonsForCourse(item.slug, item, content.courses, content.courseGuides);

  return (
    <AdminShell title="Course preview">
      <p className="text-sm text-muted-foreground">
        Recorded sessions and quizzes come from the course structure. Edit them on the course listing.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <AppLink href={`/admin/catalog/${item.id}`} className="text-sm font-medium text-navy underline underline-offset-4">
          Edit course structure
        </AppLink>
        <AppLink href={`/learn/courses/${item.slug}?tab=Modules`} className="text-sm font-medium text-navy underline underline-offset-4">
          Open modules
        </AppLink>
      </div>
      <ul className="mt-4 space-y-3">
        {lessons.map((lesson) => (
          <li key={lesson.id} className="rounded-xl border border-border p-4">
            <p className="text-sm font-medium text-muted-foreground">{lesson.module}</p>
            <p className="font-semibold text-navy">{lesson.title}</p>
            <p className="text-sm capitalize text-muted-foreground">{lesson.type.replace("_", " ")}</p>
            {lesson.notes ? <p className="mt-1 text-sm text-muted-foreground">{lesson.notes}</p> : null}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
