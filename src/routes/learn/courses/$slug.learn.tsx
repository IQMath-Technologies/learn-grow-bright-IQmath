import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { RequireAuth } from "@/components/app/RequireAuth";
import { EmptyState } from "@/components/app/EmptyState";
import { ItemPlaceholder } from "@/components/common/Placeholders";
import { AppLink } from "@/components/common/AppLink";
import { CodingCoursePlayer } from "@/components/coding/CodingCoursePlayer";
import { useActivity } from "@/lib/activity";
import { useAdminSession } from "@/lib/admin-session";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";
import { courseAccess, isCoursePublished } from "@/lib/course-access";
import { courseModulesHref } from "@/lib/course-lesson-context";
import { courseMeta } from "@/lib/lms-store";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/learn/courses/$slug/learn")({
  head: () => ({ meta: [{ title: "Course | IQmath Technologies" }] }),
  component: CourseLearn,
});

function CourseLearn() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const { overrides, ready } = useCatalog();
  const activity = useActivity();
  const { user } = useSession();
  const { admin, ready: adminReady } = useAdminSession();
  const [nowMs, setNowMs] = useState<number | null>(null);
  const item = managedCatalog(overrides).find((entry) => entry.kind === "course" && entry.slug === slug);
  const meta = item ? courseMeta(item.id) : null;

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const access =
    item && nowMs !== null
      ? courseAccess({
          courseId: item.id,
          published: isCoursePublished(item.id, overrides.hidden),
          instructor: Boolean(admin),
          userId: user?.id ?? null,
          enrolledIds: activity.state.enrolled,
          nowMs,
        })
      : null;

  useEffect(() => {
    if (!item || !meta || meta.courseType === "coding") return;
    if (!ready || !activity.ready || !adminReady) return;
    void navigate({ href: courseModulesHref(item.slug, user ? "app" : "public") });
  }, [activity.ready, adminReady, item, meta, navigate, ready, user]);

  const body =
    !ready || !activity.ready || !adminReady || nowMs === null ? (
      <ItemPlaceholder />
    ) : !item || !meta ? (
      <div className="container-page py-16">
        <EmptyState title="Course not found" note="Open a course from the catalog." />
      </div>
    ) : meta.courseType !== "coding" ? (
      <ItemPlaceholder />
    ) : access?.reason === "trial_expired" ? (
      <div className="container-page py-16">
        <h1 className="text-3xl font-semibold text-navy lg:text-4xl">Your trial has ended</h1>
        <p className="mt-3 text-muted-foreground">Enroll or upgrade to keep watching this course.</p>
      </div>
    ) : !access?.canPlay ? (
      <div className="container-page py-16">
        <h1 className="text-3xl font-semibold text-navy lg:text-4xl">{item.title}</h1>
        <p className="mt-3 max-w-[40rem] text-muted-foreground">
          Enroll in this course to open the challenges. Lesson links stay hidden until enrollment.
        </p>
        <AppLink
          href={`/dashboard/catalog/learn/courses/${item.slug}`}
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-primary px-6 py-2 font-medium text-primary-foreground"
        >
          Open course to enroll
        </AppLink>
      </div>
    ) : (
      <CodingCoursePlayer
        courseId={item.id}
        slug={item.slug}
        title={item.title}
        language={meta.language ?? "python"}
      />
    );

  if (admin) return body;
  return <RequireAuth>{body}</RequireAuth>;
}
