import { createFileRoute } from "@tanstack/react-router";

import { ItemPlaceholder } from "@/components/common/Placeholders";
import { CourseDetailsPanel } from "@/components/learn/CourseDetailsPanel";
import { CourseGuidePanel } from "@/components/learn/CourseGuidePanel";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";
import { courseGuideFor } from "@/lib/course-guide";
import { lessonsForCourse } from "@/lib/course-lessons";
import { courseMeta, readLms } from "@/lib/lms-store";
import { priceText } from "@/lib/plans";

export const Route = createFileRoute("/share/courses/$id")({
  head: () => ({ meta: [{ title: "Course | IQmath Technologies" }] }),
  component: ShareCoursePage,
});

function ShareCoursePage() {
  const { id } = Route.useParams();
  const { overrides, content, ready } = useCatalog();
  const item = managedCatalog(overrides).find((entry) => entry.id === id && entry.kind === "course");
  const meta = courseMeta(id);
  const published = item ? !overrides.hidden.includes(item.id) && meta.published : false;

  if (!ready) return <ItemPlaceholder />;
  if (!item || !published) {
    return (
      <div className="container-page py-16">
        <h1 className="text-3xl font-semibold text-navy lg:text-4xl">Course not available</h1>
        <p className="mt-3 text-muted-foreground">This course is not published.</p>
      </div>
    );
  }

  const lessons = lessonsForCourse(item.slug, content.courses);
  const guide = courseGuideFor(item.slug, item, lessons, content.courseGuides);
  const challenges = readLms().challenges.filter((entry) => entry.courseId === item.id);

  return (
    <div className="container-page space-y-8 py-8 lg:space-y-12 lg:py-12">
      <div>
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{item.title}</h1>
        <p className="mt-3 max-w-[36rem] text-pretty text-muted-foreground lg:text-lg">{item.summary}</p>
        <p className="mt-4 text-lg font-semibold text-navy">{priceText(item.priceInr)}</p>
        {meta.courseType === "coding" ? (
          <p className="mt-1 text-muted-foreground">{challenges.length} coding problems, locked until you enroll</p>
        ) : null}
      </div>
      <CourseDetailsPanel item={item} />
      <CourseGuidePanel tab="Agenda" guide={guide} />
      <CourseGuidePanel tab="Modules" guide={guide} />
      <CourseGuidePanel tab="Reference notes" guide={guide} />
    </div>
  );
}
