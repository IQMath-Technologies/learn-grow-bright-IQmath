import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { AdminSessionUser } from "@/lib/admin-types";
import { openTestDatabase } from "@/server/test/database";

import {
  saveCourse,
  publishCourse,
  unpublishCourse,
  deleteCourse,
  listStaffCourses,
  getStaffCourse,
  listPublishedCourses,
  getPublishedCourse,
  type CourseInput,
} from "./courses";

let test: Awaited<ReturnType<typeof openTestDatabase>>;

const staff: AdminSessionUser = {
  id: crypto.randomUUID(),
  name: "Course Editor",
  email: "editor@example.test",
  role: "content_editor",
};

const support: AdminSessionUser = {
  ...staff,
  role: "support",
};

const input: CourseInput = {
  title: "Java Programming",
  slug: "java-programming",
  summary: "Learn Java basics",
  description: "Java programming course",
  topic: "Programming",
  level: "Beginner",
  modules: [
    {
      title: "Java Basics",
      lessons: [
        {
          title: "Variables",
          content: "Private lesson content",
          videoService: "youtube",
          videoId: "dQw4w9WgXcQ",
        },
        {
          title: "Data Types",
          content: "Learn data types",
          videoService: null,
          videoId: null,
        },
      ],
    },
  ],
};

beforeAll(async () => {
  test = await openTestDatabase();
});

afterAll(async () => {
  await test.close();
});

describe("Course persistence", () => {
  it("allows staff to save, publish and manage a course", async () => {
    const course = await saveCourse(test.db, staff, input);

    expect(course.status).toBe("draft");
    expect(course.modules).toHaveLength(1);
    expect(course.modules[0]?.lessons).toHaveLength(2);

    expect(await listStaffCourses(test.db, staff)).toHaveLength(1);

    expect(await listPublishedCourses(test.db)).toHaveLength(0);

    await expect(getPublishedCourse(test.db, course.slug)).rejects.toMatchObject({
      code: "not_found",
    });

    await publishCourse(test.db, staff, course.id);

    expect(await listPublishedCourses(test.db)).toHaveLength(1);

    const published = await getPublishedCourse(test.db, course.slug);

    expect(published.status).toBe("published");

    const lesson = published.modules[0]?.lessons[0];

    expect(lesson?.title).toBe("Variables");
    expect(lesson).not.toHaveProperty("content");
    expect(lesson).not.toHaveProperty("videoId");
    expect(lesson).not.toHaveProperty("videoService");

    await unpublishCourse(test.db, staff, course.id);

    expect(await listPublishedCourses(test.db)).toHaveLength(0);

    await deleteCourse(test.db, staff, course.id);

    await expect(getStaffCourse(test.db, staff, course.id)).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("rejects unauthorized course management", async () => {
    await expect(saveCourse(test.db, support, input)).rejects.toMatchObject({ code: "forbidden" });

    await expect(saveCourse(test.db, null, input)).rejects.toMatchObject({ code: "forbidden" });

    await expect(listStaffCourses(test.db, support)).rejects.toMatchObject({ code: "forbidden" });

    await expect(publishCourse(test.db, support, crypto.randomUUID())).rejects.toMatchObject({
      code: "forbidden",
    });
  });
});

describe("Course validation", () => {
  it("rejects duplicate course slugs", async () => {
    const course = await saveCourse(test.db, staff, input);

    await expect(saveCourse(test.db, staff, input)).rejects.toMatchObject({ code: "invalid" });

    await deleteCourse(test.db, staff, course.id);
  });

  it("rejects empty course titles", async () => {
    await expect(
      saveCourse(test.db, staff, {
        ...input,
        title: "",
      }),
    ).rejects.toMatchObject({ name: "ZodError" });
  });

  it("preserves module and lesson ordering", async () => {
    const course = await saveCourse(test.db, staff, {
      ...input,
      modules: [...input.modules, { title: "OOP", lessons: [] }],
    });

    expect(course.modules.map((m) => m.title)).toEqual(["Java Basics", "OOP"]);

    expect(course.modules[0]?.lessons.map((l) => l.title)).toEqual(["Variables", "Data Types"]);

    await deleteCourse(test.db, staff, course.id);
  });
});

describe("Course updates", () => {
  it("allows staff to update an existing course", async () => {
    const course = await saveCourse(test.db, staff, input);

    const updated = await saveCourse(test.db, staff, {
      ...input,
      id: course.id,
      title: "Advanced Java",
      modules: [{ title: "Collections", lessons: [] }],
    });

    expect(updated.id).toBe(course.id);
    expect(updated.title).toBe("Advanced Java");
    expect(updated.modules).toHaveLength(1);
    expect(updated.modules[0]?.title).toBe("Collections");

    await deleteCourse(test.db, staff, course.id);
  });

  it("rolls back a failed course update", async () => {
    const course = await saveCourse(test.db, staff, input);

    const module = course.modules[0];

    if (!module) throw new Error("Missing test module");

    await expect(
      saveCourse(test.db, staff, {
        ...input,
        id: course.id,
        title: "Failed Update",
        modules: [
          { id: module.id, title: module.title, lessons: [] },
          { id: module.id, title: module.title, lessons: [] },
        ],
      }),
    ).rejects.toMatchObject({ code: "invalid" });

    const saved = await getStaffCourse(test.db, staff, course.id);

    expect(saved.title).toBe(input.title);
    expect(saved.modules).toEqual(course.modules);

    await deleteCourse(test.db, staff, course.id);
  });
});

describe("Course security", () => {
  it("rejects invalid YouTube video IDs", async () => {
    await expect(
      saveCourse(test.db, staff, {
        ...input,
        modules: [
          {
            title: "Java Basics",
            lessons: [
              {
                title: "Variables",
                content: "Lesson content",
                videoService: "youtube",
                videoId: "invalid",
              },
            ],
          },
        ],
      }),
    ).rejects.toMatchObject({ name: "ZodError" });
  });

  it("prevents unauthorized course modifications", async () => {
    const course = await saveCourse(test.db, staff, input);

    await expect(getStaffCourse(test.db, support, course.id)).rejects.toMatchObject({
      code: "forbidden",
    });

    await expect(deleteCourse(test.db, support, course.id)).rejects.toMatchObject({
      code: "forbidden",
    });

    await expect(unpublishCourse(test.db, support, course.id)).rejects.toMatchObject({
      code: "forbidden",
    });

    await deleteCourse(test.db, staff, course.id);
  });
});
