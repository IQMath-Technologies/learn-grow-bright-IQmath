import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { AdminSessionUser } from "@/lib/admin-types";
import type { Database } from "@/server/db";
import type { CourseInput } from "@/server/courses/courses";

const courseId = z.object({
  courseId: z.string().uuid(),
});

async function forStaff<T>(work: (db: Database, admin: AdminSessionUser) => Promise<T>) {
  const { runAction, PlatformError } = await import("@/server/platform/errors");

  return runAction(async () => {
    const { readAdminSession } = await import("@/server/admin-session");
    const { getDb } = await import("@/server/db");

    const admin = await readAdminSession();

    if (!admin || (admin.role !== "super_admin" && admin.role !== "content_editor")) {
      throw new PlatformError("forbidden", "Your staff role does not allow this.");
    }

    return work(await getDb(), admin);
  });
}

export const listStaffCoursesFn = createServerFn({
  method: "GET",
}).handler(async () => {
  const { listStaffCourses } = await import("@/server/courses/courses");

  return forStaff(listStaffCourses);
});

export const getStaffCourseFn = createServerFn({
  method: "GET",
})
  .validator(courseId)
  .handler(async ({ data }) => {
    const { getStaffCourse } = await import("@/server/courses/courses");

    return forStaff((db, admin) => getStaffCourse(db, admin, data.courseId));
  });

export const saveCourseFn = createServerFn({
  method: "POST",
})
  .validator((data: CourseInput) => data)
  .handler(async ({ data }) => {
    const { saveCourse } = await import("@/server/courses/courses");

    return forStaff((db, admin) => saveCourse(db, admin, data));
  });

export const publishCourseFn = createServerFn({
  method: "POST",
})
  .validator(courseId)
  .handler(async ({ data }) => {
    const { publishCourse } = await import("@/server/courses/courses");

    return forStaff((db, admin) => publishCourse(db, admin, data.courseId));
  });

export const unpublishCourseFn = createServerFn({
  method: "POST",
})
  .validator(courseId)
  .handler(async ({ data }) => {
    const { unpublishCourse } = await import("@/server/courses/courses");

    return forStaff((db, admin) => unpublishCourse(db, admin, data.courseId));
  });

export const deleteCourseFn = createServerFn({
  method: "POST",
})
  .validator(courseId)
  .handler(async ({ data }) => {
    const { deleteCourse } = await import("@/server/courses/courses");

    return forStaff((db, admin) => deleteCourse(db, admin, data.courseId));
  });

export const listPublishedCoursesFn = createServerFn({
  method: "GET",
}).handler(async () => {
  const { getDb } = await import("@/server/db");
  const { runAction } = await import("@/server/platform/errors");
  const { listPublishedCourses } = await import("@/server/courses/courses");

  return runAction(async () => listPublishedCourses(await getDb()));
});

export const getPublishedCourseFn = createServerFn({
  method: "GET",
})
  .validator(
    z.object({
      slug: z.string().min(1).max(191),
    }),
  )
  .handler(async ({ data }) => {
    const { getDb } = await import("@/server/db");
    const { runAction } = await import("@/server/platform/errors");
    const { getPublishedCourse } = await import("@/server/courses/courses");

    return runAction(async () => getPublishedCourse(await getDb(), data.slug));
  });
