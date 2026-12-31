import { Check, ChevronDown, CirclePlay, FileText } from "lucide-react";

import type { CourseLesson } from "@/lib/content-store";
import { cn } from "@/lib/utils";

export function CoursePlayerSidebar({
  modules,
  openModules,
  lessons,
  activeId,
  done,
  onToggleModule,
  onSelectLesson,
}: {
  modules: { title: string; lessons: CourseLesson[] }[];
  openModules: string[];
  lessons: CourseLesson[];
  activeId: string;
  done: string[];
  onToggleModule: (title: string) => void;
  onSelectLesson: (index: number) => void;
}) {
  return (
    <nav aria-label="Lessons" className="h-fit">
      <h2 className="text-lg font-semibold text-navy">Lessons</h2>
      <div className="mt-2 divide-y divide-border border-y border-border">
        {modules.map((module) => {
          const open = openModules.includes(module.title);
          const moduleDone = module.lessons.every((entry) => done.includes(entry.id));
          return (
            <section key={module.title} className="py-1">
              <button
                type="button"
                aria-expanded={open}
                className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm font-semibold text-navy"
                onClick={() => onToggleModule(module.title)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {moduleDone ? <Check className="size-4 shrink-0" aria-label="Done" /> : null}
                  {module.title}
                </span>
                <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden="true" />
              </button>
              {open ? (
                <ol className="space-y-1 pb-2">
                  {module.lessons.map((entry) => {
                    const lessonIndex = lessons.findIndex((item) => item.id === entry.id);
                    const active = entry.id === activeId;
                    const isDone = done.includes(entry.id);
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          aria-current={active ? "true" : undefined}
                          className={cn(
                            "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm",
                            active ? "bg-secondary font-medium text-navy" : "hover:bg-accent",
                            isDone && !active && "text-muted-foreground",
                          )}
                          onClick={() => onSelectLesson(lessonIndex)}
                        >
                          {isDone ? (
                            <Check className="size-4 shrink-0" aria-label="Done" />
                          ) : entry.type === "video" ? (
                            <CirclePlay className="size-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <FileText className="size-4 shrink-0" aria-hidden="true" />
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
    </nav>
  );
}
