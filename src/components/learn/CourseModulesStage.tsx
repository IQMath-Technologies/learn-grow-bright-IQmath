import { useEffect, useState } from "react";

import { CourseModulesPanel } from "@/components/learn/CourseModulesPanel";
import { CoursePlayer } from "@/components/learn/CoursePlayer";
import { TextPlaceholder } from "@/components/common/Placeholders";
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
    return <TextPlaceholder />;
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
      <div className="space-y-8">
        <section className="rounded-2xl bg-secondary p-5 lg:p-6">
          <h2 className="text-lg font-semibold text-navy">Your trial has ended</h2>
          <p className="mt-1 text-muted-foreground">Enroll or upgrade to keep watching this course.</p>
        </section>
        <CourseModulesPanel modules={guide.modules} />
      </div>
    );
  }

  if (access.canPlay && meta.courseType !== "coding") {
    return <CoursePlayer courseId={item.id} slug={item.slug} title={item.title} modules={guide.modules} />;
  }

  return (
    <div className="space-y-6">
      <CourseModulesPanel modules={guide.modules} />
      {meta.courseType === "coding" && access.canPlay ? (
        <p className="text-muted-foreground">
          Open the coding challenges from{" "}
          <AppLink href={`/learn/courses/${item.slug}/learn`} className="font-medium text-navy underline underline-offset-4">
            the challenge workspace
          </AppLink>
          .
        </p>
      ) : (
        <p className="text-muted-foreground">Enroll to watch the recorded sessions in Modules.</p>
      )}
    </div>
  );
}
