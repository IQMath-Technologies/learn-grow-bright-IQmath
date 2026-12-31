import { AppLink } from "@/components/common/AppLink";
import { BackLink } from "@/components/common/BackLink";
import { textLink } from "@/components/common/DetailParts";
import { TextPlaceholder } from "@/components/common/Placeholders";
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
    return (
      <div className="container-page py-8">
        <TextPlaceholder />
      </div>
    );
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
    <article className="container-page pt-2 pb-12 lg:pt-4">
      <BackLink href={courseDetailHref(slug, surface)} label={item.title} />
      <h1 className="mt-2 text-3xl font-semibold text-balance text-navy lg:text-4xl">{page.title}</h1>
      <p className="mt-4 max-w-[40rem] text-pretty whitespace-pre-wrap text-muted-foreground">{page.body}</p>
      {guide.pages.length > 1 ? (
        <nav aria-label="More course pages" className="mt-12">
          <h2 className="text-2xl font-semibold text-navy">More course pages</h2>
          <ul className="mt-2 space-y-1">
            {guide.pages
              .filter((entry) => entry.slug !== page.slug)
              .map((entry) => (
                <li key={entry.id}>
                  <AppLink
                    href={coursePageHref(slug, entry.slug, surface)}
                    className={textLink}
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
