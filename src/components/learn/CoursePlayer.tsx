import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CodeCompiler } from "@/components/coding/CodeCompiler";
import { CertificateClaim } from "@/components/learn/CertificateClaim";
import { CourseLessonCopy } from "@/components/learn/CourseLessonCopy";
import { CoursePlayerSidebar } from "@/components/learn/CoursePlayerSidebar";
import { CourseQuizPanel } from "@/components/learn/CourseQuizPanel";
import { DelayedVideoPlayer } from "@/components/learn/DelayedVideoPlayer";
import { TextPlaceholder } from "@/components/common/Placeholders";
import { Field } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useActivity } from "@/lib/activity";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";
import type { CourseLesson } from "@/lib/content-store";
import { lessonExplain } from "@/lib/course-lesson-context";
import { syncedLessonsForCourse } from "@/lib/course-lessons";
import type { CourseModule } from "@/lib/course-modules";
import { readExtras, writeExtras } from "@/lib/lms-extras";
import { useSession } from "@/lib/session";
import { youtubeIdFromUrl } from "@/lib/video-url";

export function CoursePlayer({
  courseId,
  slug,
  title,
  modules,
}: {
  courseId: string;
  slug: string;
  title: string;
  modules: CourseModule[];
}) {
  const { state, completeLesson } = useActivity();
  const { user } = useSession();
  const { content, overrides, ready } = useCatalog();
  const [assignmentLink, setAssignmentLink] = useState("");
  const item = managedCatalog(overrides).find((entry) => entry.kind === "course" && entry.slug === slug);
  const lessons = useMemo(
    () => (item ? syncedLessonsForCourse(slug, item, content.courses, content.courseGuides) : []),
    [content.courseGuides, content.courses, item, slug],
  );
  const [index, setIndex] = useState(0);
  const [openModules, setOpenModules] = useState<string[] | null>(null);
  const lesson = lessons[index] ?? lessons[0];
  const done = useMemo(() => state.completedLessons[courseId] ?? [], [courseId, state.completedLessons]);
  const completedCount = done.filter((id) => lessons.some((entry) => entry.id === id)).length;
  const percent = lessons.length === 0 ? 0 : Math.round((completedCount / lessons.length) * 100);
  const grouped = useMemo(() => groupLessons(lessons), [lessons]);
  const visibleModules = openModules ?? grouped.map((entry) => entry.title);
  const explain = lesson ? lessonExplain(modules, lesson.id) : null;

  const markComplete = (lessonId: string) => {
    if (done.includes(lessonId)) return;
    completeLesson(courseId, lessonId);
  };

  useEffect(() => {
    const ids = lessons
      .filter((entry) => entry.type === "video")
      .map((entry) => youtubeIdFromUrl(entry.url))
      .filter((id): id is string => Boolean(id))
      .slice(0, 4);
    for (const id of ids) {
      const href = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      if (document.querySelector(`link[href="${href}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.as = "image";
      link.href = href;
      document.head.appendChild(link);
    }
  }, [lessons]);

  useEffect(() => {
    if (!lesson || lesson.type !== "note") return;
    if (done.includes(lesson.id)) return;
    completeLesson(courseId, lesson.id);
  }, [completeLesson, courseId, done, lesson]);

  if (!ready) return <TextPlaceholder />;
  if (!lesson) return <p className="py-6 text-muted-foreground">No lessons published for this course yet.</p>;

  return (
    <div>
      <div className="flex items-center gap-4">
        <Progress className="max-w-sm" value={percent} aria-label={`${title} progress`} />
        <p className="shrink-0 text-sm text-muted-foreground">{percent}% complete</p>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-12">
        <div className="order-2 lg:order-1">
          <CoursePlayerSidebar
            modules={grouped}
            openModules={visibleModules}
            lessons={lessons}
            activeId={lesson.id}
            done={done}
            onToggleModule={(moduleTitle) =>
              setOpenModules((current) => {
                const titles = current ?? grouped.map((entry) => entry.title);
                return titles.includes(moduleTitle)
                  ? titles.filter((entry) => entry !== moduleTitle)
                  : [...titles, moduleTitle];
              })
            }
            onSelectLesson={setIndex}
          />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          {lesson.type === "video" || lesson.type === "live_class" ? (
            <DelayedVideoPlayer
              key={lesson.id}
              lessonId={lesson.id}
              url={lesson.url}
              onEnded={() => {
                if (done.includes(lesson.id)) return;
                markComplete(lesson.id);
                toast.success("Lesson completed");
              }}
            />
          ) : null}
          {lesson.type === "code_test" ? <CodeCompiler problems={lesson.testConfig} /> : null}
          {lesson.type === "assignment" ? (
            <form
              className="max-w-[34rem] space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!user) return;
                const extras = readExtras();
                writeExtras({
                  ...extras,
                  submissions: [
                    {
                      id: crypto.randomUUID(),
                      userId: user.id,
                      studentName: user.name,
                      courseId,
                      lessonId: lesson.id,
                      lessonTitle: lesson.title,
                      fileName: "",
                      link: assignmentLink.trim(),
                      status: "submitted",
                      at: new Date().toISOString(),
                    },
                    ...extras.submissions.filter(
                      (entry) => !(entry.userId === user.id && entry.lessonId === lesson.id),
                    ),
                  ],
                });
                markComplete(lesson.id);
                toast.success("Assignment submitted.");
              }}
            >
              <Field label="Assignment file or project link">
                {(control) => (
                  <Input
                    {...control}
                    value={assignmentLink}
                    onChange={(event) => setAssignmentLink(event.target.value)}
                  />
                )}
              </Field>
              <Button type="submit" size="xl">Submit assignment</Button>
            </form>
          ) : null}
          {lesson.type === "quiz" ? (
            <CourseQuizPanel
              questions={lesson.quizQuestions}
              onChecked={() => {
                markComplete(lesson.id);
              }}
            />
          ) : null}
          {lesson.type === "live_test" || lesson.type === "assignment" ? (
            <p className="mt-4 text-muted-foreground">
              {lesson.url ? (
                <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4">
                  Open {lesson.type.replace("_", " ")}
                </a>
              ) : (
                "No link saved for this lesson yet."
              )}
            </p>
          ) : null}
          <CourseLessonCopy lesson={lesson} explain={explain} />
          <div className="mt-8 flex flex-wrap items-start gap-3 border-t border-border pt-6">
            <Button type="button" size="xl" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Previous
            </Button>
            <Button
              type="button"
              size="xl"
              disabled={index === lessons.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              Next
            </Button>
            <CertificateClaim courseId={courseId} title={title} eligible={percent === 100} />
          </div>
        </div>
      </div>
    </div>
  );
}

function groupLessons(lessons: CourseLesson[]) {
  const grouped: { title: string; lessons: CourseLesson[] }[] = [];
  for (const lesson of lessons) {
    const current = grouped.find((entry) => entry.title === lesson.module);
    if (current) current.lessons.push(lesson);
    else grouped.push({ title: lesson.module, lessons: [lesson] });
  }
  return grouped;
}
