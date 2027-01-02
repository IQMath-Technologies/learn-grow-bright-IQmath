import { z } from "zod";

import { and, asc, eq, inArray } from "drizzle-orm";

import { inTransaction, type Database } from "@/server/db";
import { courses, courseModules, courseLessons } from "@/server/courses/schema";

import type { AdminSessionUser } from "@/lib/admin-types";
import { PlatformError, isDuplicateKey } from "@/server/platform/errors";

const lessonInput = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(1).max(191),
    content: z.string().max(10000),
    videoService: z.enum(["youtube", "google_drive"]).nullable(),
    videoId: z.string().trim().min(1).max(191).nullable(),
  })
  .superRefine((lesson, ctx) => {
    const { videoService, videoId } = lesson;

    if ((videoService === null) !== (videoId === null)) {
      ctx.addIssue({
        code: "custom",
        message: "Video service and ID must be provided together.",
        path: ["videoId"],
      });
      return;
    }

    if (videoId === null) return;

    if (videoService === "youtube" && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      ctx.addIssue({
        code: "custom",
        message: "Invalid YouTube video ID.",
        path: ["videoId"],
      });
    }

    if (videoService === "google_drive" && !/^[A-Za-z0-9_-]+$/.test(videoId)) {
      ctx.addIssue({
        code: "custom",
        message: "Invalid Google Drive video ID.",
        path: ["videoId"],
      });
    }
  });

const moduleInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(191),
  lessons: z.array(lessonInput).max(100),
});

export const courseInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(191),
  slug: z
    .string()
    .min(1)
    .max(191)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: z.string().trim().max(300),
  description: z.string().max(10000),
  topic: z.string().trim().min(1).max(191),
  level: z.string().trim().min(1).max(64),
  modules: z.array(moduleInput).max(100),
});

export type CourseInput = z.infer<typeof courseInput>;

export function requireCourseStaff(admin: AdminSessionUser | null) {
  if (!admin || (admin.role !== "super_admin" && admin.role !== "content_editor")) {
    throw new PlatformError("forbidden", "Your staff role does not allow this.");
  }
}

export async function listStaffCourses(db: Database, admin: AdminSessionUser | null) {
  requireCourseStaff(admin);

  return db.select().from(courses).orderBy(asc(courses.title));
}

export async function getStaffCourse(
  db: Database,
  admin: AdminSessionUser | null,
  courseId: string,
) {
  requireCourseStaff(admin);

  const [course] = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1);

  if (!course) {
    throw new PlatformError("not_found", "Course was not found.");
  }

  const modules = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.courseId, courseId))
    .orderBy(asc(courseModules.position));

  const moduleIds = modules.map((module) => module.id);

  const lessons =
    moduleIds.length === 0
      ? []
      : await db
          .select()
          .from(courseLessons)
          .where(inArray(courseLessons.moduleId, moduleIds))
          .orderBy(asc(courseLessons.position));

  return {
    ...course,
    modules: modules.map((module) => ({
      ...module,
      lessons: lessons.filter((lesson) => lesson.moduleId === module.id),
    })),
  };
}

export async function saveCourse(db: Database, admin: AdminSessionUser | null, input: CourseInput) {
  requireCourseStaff(admin);

  const data = courseInput.parse(input);
  const courseId = data.id ?? crypto.randomUUID();
  const now = new Date();

  await inTransaction(db, async (tx) => {
    const values = {
      title: data.title,
      slug: data.slug,
      summary: data.summary,
      description: data.description,
      topic: data.topic,
      level: data.level,
      updatedAt: now,
    };

    if (data.id) {
      const [existing] = await tx
        .select()
        .from(courses)
        .where(eq(courses.id, courseId))
        .for("update");

      if (!existing) {
        throw new PlatformError("not_found", "Course was not found.");
      }

      const existingModules = await tx
        .select()
        .from(courseModules)
        .where(eq(courseModules.courseId, courseId));

      const moduleIds = existingModules.map((module) => module.id);

      const existingLessons =
        moduleIds.length === 0
          ? []
          : await tx.select().from(courseLessons).where(inArray(courseLessons.moduleId, moduleIds));

      const allowedModules = new Set(moduleIds);

      const allowedLessons = new Map(existingLessons.map((lesson) => [lesson.id, lesson.moduleId]));

      for (const module of data.modules) {
        if (module.id && !allowedModules.has(module.id)) {
          throw new PlatformError("invalid", "Module does not belong to this course.");
        }

        for (const lesson of module.lessons) {
          if (lesson.id && (!module.id || allowedLessons.get(lesson.id) !== module.id)) {
            throw new PlatformError("invalid", "Lesson does not belong to this module.");
          }
        }
      }

      await tx.update(courses).set(values).where(eq(courses.id, courseId));

      await tx.delete(courseModules).where(eq(courseModules.courseId, courseId));
    } else {
      if (
        data.modules.some(
          (module) =>
            module.id !== undefined || module.lessons.some((lesson) => lesson.id !== undefined),
        )
      ) {
        throw new PlatformError("invalid", "New courses must not contain existing record IDs.");
      }

      await tx.insert(courses).values({
        ...values,
        id: courseId,
        status: "draft",
        createdAt: now,
      });
    }

    for (const [position, module] of data.modules.entries()) {
      const moduleId = module.id ?? crypto.randomUUID();

      await tx.insert(courseModules).values({
        id: moduleId,
        courseId,
        title: module.title,
        position,
      });

      if (module.lessons.length > 0) {
        await tx.insert(courseLessons).values(
          module.lessons.map((lesson, position) => ({
            id: lesson.id ?? crypto.randomUUID(),
            moduleId,
            title: lesson.title,
            content: lesson.content,
            videoService: lesson.videoService,
            videoId: lesson.videoId,
            position,
          })),
        );
      }
    }
  }).catch((error: unknown) => {
    if (isDuplicateKey(error)) {
      throw new PlatformError("invalid", "A course slug or record ID already exists.");
    }

    throw error;
  });

  return getStaffCourse(db, admin, courseId);
}

async function changeCourseStatus(
  db: Database,
  admin: AdminSessionUser | null,
  courseId: string,
  status: "draft" | "published",
) {
  requireCourseStaff(admin);

  await inTransaction(db, async (tx) => {
    const [course] = await tx.select().from(courses).where(eq(courses.id, courseId)).for("update");

    if (!course) {
      throw new PlatformError("not_found", "Course was not found.");
    }

    await tx
      .update(courses)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(courses.id, courseId));
  });

  return getStaffCourse(db, admin, courseId);
}

export async function publishCourse(
  db: Database,
  admin: AdminSessionUser | null,
  courseId: string,
) {
  return changeCourseStatus(db, admin, courseId, "published");
}

export async function unpublishCourse(
  db: Database,
  admin: AdminSessionUser | null,
  courseId: string,
) {
  return changeCourseStatus(db, admin, courseId, "draft");
}

export async function deleteCourse(db: Database, admin: AdminSessionUser | null, courseId: string) {
  requireCourseStaff(admin);

  await inTransaction(db, async (tx) => {
    const [course] = await tx.select().from(courses).where(eq(courses.id, courseId)).for("update");

    if (!course) {
      throw new PlatformError("not_found", "Course was not found.");
    }

    await tx.delete(courses).where(eq(courses.id, courseId));
  });

  return { id: courseId };
}

export async function listPublishedCourses(db: Database) {
  return db
    .select()
    .from(courses)
    .where(eq(courses.status, "published"))
    .orderBy(asc(courses.title));
}

export async function getPublishedCourse(db: Database, slug: string) {
  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.slug, slug), eq(courses.status, "published")))
    .limit(1);

  if (!course) {
    throw new PlatformError("not_found", "Course was not found.");
  }

  const modules = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.courseId, course.id))
    .orderBy(asc(courseModules.position));

  const moduleIds = modules.map((module) => module.id);

  const lessons =
    moduleIds.length === 0
      ? []
      : await db
          .select({
            id: courseLessons.id,
            moduleId: courseLessons.moduleId,
            title: courseLessons.title,
            position: courseLessons.position,
          })
          .from(courseLessons)
          .where(inArray(courseLessons.moduleId, moduleIds))
          .orderBy(asc(courseLessons.position));

  return {
    ...course,
    modules: modules.map((module) => ({
      ...module,
      lessons: lessons.filter((lesson) => lesson.moduleId === module.id),
    })),
  };
}
