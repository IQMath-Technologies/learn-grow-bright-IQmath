import { AppLink } from "@/components/common/AppLink";
import { EmptyState } from "@/components/app/EmptyState";
import type { Surface } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import { courseDetailHref, courseGuideFor, coursePageHref } from "@/lib/course-guide";
import { lessonsForCourse } from "@/lib/course-lessons";

export function CourseDynamicPage({
  slug,
  pageSlug,
  surface = "public",
}: {
  slug: string;
  pageSlug: string;
  surface?: Surface;
}) {
  const { items, content, ready } = useCatalog();
  const item = items.find((entry) => entry.kind === "course" && entry.slug === slug);

  if (!ready) {
    return <p className="container-page py-8 text-sm text-muted-foreground">Loading course page…</p>;
  }
  if (!item) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Course not found" note="Open a course from the catalog." />
      </div>
    );
  }

  const guide = courseGuideFor(slug, item, lessonsForCourse(slug, content.courses), content.courseGuides);
  const page = guide.pages.find((entry) => entry.slug === pageSlug);

  if (!page) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Page not found" note="Open a page from the course listing." />
      </div>
    );
  }

  return (
    <article className="container-page py-6 sm:py-8">
      <AppLink
        href={courseDetailHref(slug, surface)}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-primary"
      >
        Back to {item.title}
      </AppLink>
      <p className="mt-3 text-sm font-semibold text-primary">Course page</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-navy">{page.title}</h1>
      <p className="mt-4 max-w-3xl whitespace-pre-wrap text-muted-foreground">{page.body}</p>
      {guide.pages.length > 1 ? (
        <nav className="mt-8 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold text-navy">More course pages</h2>
          <ul className="mt-2 space-y-1">
            {guide.pages
              .filter((entry) => entry.slug !== page.slug)
              .map((entry) => (
                <li key={entry.id}>
                  <AppLink
                    href={coursePageHref(slug, entry.slug, surface)}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
                  >
                    {entry.title}
                  </AppLink>
                </li>
              ))}
          </ul>
        </nav>
      ) : null}
    </article>
  );
}
