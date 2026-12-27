import { useEffect, useState } from "react";

import { CourseModulesPanel } from "@/components/learn/CourseModulesPanel";
import { CoursePlayer } from "@/components/learn/CoursePlayer";
import { AppLink } from "@/components/common/AppLink";
import { useActivity } from "@/lib/activity";
import { useAdminSession } from "@/lib/admin-session";
import { useCatalog } from "@/lib/catalog-context";
import type { CatalogItem } from "@/lib/catalog";
import { courseAccess, isCoursePublished } from "@/lib/course-access";
import type { CourseGuide } from "@/lib/course-guide";
import { courseMeta } from "@/lib/lms-store";
import { useSession } from "@/lib/session";

export function CourseModulesStage({ item, guide }: { item: CatalogItem; guide: CourseGuide }) {
  const activity = useActivity();
  const { user } = useSession();
  const { admin, ready: adminReady } = useAdminSession();
  const { overrides } = useCatalog();
  const [nowMs, setNowMs] = useState<number | null>(null);
  const meta = courseMeta(item.id);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  if (!activity.ready || !adminReady || nowMs === null) {
    return <p className="text-sm text-muted-foreground">Loading modules…</p>;
  }

  const access = courseAccess({
    courseId: item.id,
    published: isCoursePublished(item.id, overrides.hidden),
    instructor: Boolean(admin),
    userId: user?.id ?? null,
    enrolledIds: activity.state.enrolled,
    nowMs,
  });

  if (access.reason === "trial_expired") {
    return (
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold text-navy">Trial expired</h2>
        <p className="mt-2 text-sm text-muted-foreground">Enroll or upgrade to keep watching this course.</p>
        <div className="mt-4">
          <CourseModulesPanel modules={guide.modules} />
        </div>
      </section>
    );
  }

  if (access.canPlay && meta.courseType !== "coding") {
    return <CoursePlayer courseId={item.id} slug={item.slug} title={item.title} modules={guide.modules} />;
  }

  return (
    <div className="space-y-3">
      <CourseModulesPanel modules={guide.modules} />
      {meta.courseType === "coding" && access.canPlay ? (
        <p className="text-sm text-muted-foreground">
          Open the coding challenges from{" "}
          <AppLink href={`/learn/courses/${item.slug}/learn`} className="font-semibold text-primary">
            the challenge workspace
          </AppLink>
          .
        </p>
      ) : (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Enroll to watch the recorded sessions in Modules.
        </p>
      )}
    </div>
  );
}
