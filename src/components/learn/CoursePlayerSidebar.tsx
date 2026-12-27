import { Check, CirclePlay, FileText } from "lucide-react";

import type { CourseLesson } from "@/lib/content-store";

export function CoursePlayerSidebar({
  title,
  modules,
  openModules,
  lessons,
  activeId,
  done,
  onToggleModule,
  onSelectLesson,
}: {
  title: string;
  modules: { title: string; lessons: CourseLesson[] }[];
  openModules: string[];
  lessons: CourseLesson[];
  activeId: string;
  done: string[];
  onToggleModule: (title: string) => void;
  onSelectLesson: (index: number) => void;
}) {
  return (
    <aside className="h-fit rounded-2xl bg-card p-4 text-foreground">
      <p className="text-sm font-semibold text-navy">{title}</p>
      <div className="mt-3 space-y-3">
        {modules.map((module) => {
          const open = openModules.includes(module.title);
          const moduleDone = module.lessons.every((entry) => done.includes(entry.id));
          return (
            <section key={module.title}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between text-left text-sm font-semibold text-navy"
                onClick={() => onToggleModule(module.title)}
              >
                <span>
                  {moduleDone ? "✓✓ " : ""}
                  {module.title}
                </span>
                <span>{open ? "−" : "+"}</span>
              </button>
              {open ? (
                <ol className="mt-2 space-y-1">
                  {module.lessons.map((entry) => {
                    const lessonIndex = lessons.findIndex((item) => item.id === entry.id);
                    const active = entry.id === activeId;
                    const isDone = done.includes(entry.id);
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm ${
                            active ? "bg-primary-soft text-navy" : "hover:bg-accent"
                          } ${isDone ? "text-muted-foreground" : ""}`}
                          onClick={() => onSelectLesson(lessonIndex)}
                        >
                          {isDone ? (
                            <Check className="size-3.5 text-brand-green" aria-hidden="true" />
                          ) : entry.type === "video" ? (
                            <CirclePlay className="size-3.5" aria-hidden="true" />
                          ) : (
                            <FileText className="size-3.5" aria-hidden="true" />
                          )}
                          {entry.title}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
