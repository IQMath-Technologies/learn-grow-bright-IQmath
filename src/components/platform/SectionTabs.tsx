import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** Links to the parts of a long page. They stay under the top bar and underline the part being read. */
export function SectionTabs({ parts }: { parts: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(parts[0]?.id);
  const ids = parts.map((part) => part.id).join(" ");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const reading = entries.find((entry) => entry.isIntersecting);
        const [first = ""] = ids.split(" ");
        const firstTop = document.getElementById(first)?.getBoundingClientRect().top ?? 0;
        if (reading) setCurrent(reading.target.id);
        // Above the first part again, so its tab is the current one.
        else if (firstTop > window.innerHeight * 0.3) setCurrent(first);
      },
      // Only a thin band a third of the way down the screen counts as "being read".
      { rootMargin: "-30% 0px -65% 0px" },
    );
    for (const id of ids.split(" ")) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [ids]);

  return (
    <nav aria-label="On this page" className="sticky top-(--top-bar,0px) z-20 border-b border-border bg-card">
      <div className="container-page flex gap-6 overflow-x-auto [scrollbar-width:none]">
        {parts.map((part) => (
          <a
            key={part.id}
            href={`#${part.id}`}
            aria-current={current === part.id ? "true" : undefined}
            className={cn(
              "inline-flex min-h-12 shrink-0 items-center border-b-2 text-sm font-medium",
              current === part.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-navy",
            )}
          >
            {part.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
