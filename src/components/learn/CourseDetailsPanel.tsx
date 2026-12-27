import type { CatalogItem } from "@/lib/catalog";

export function CourseDetailsPanel({ item }: { item: CatalogItem }) {
  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          About the course
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
        <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          Details and tech covered
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-navy">Level</dt>
            <dd className="text-muted-foreground">{item.level}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Language</dt>
            <dd className="text-muted-foreground">{item.language}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Category</dt>
            <dd className="text-muted-foreground">{item.category}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Eligibility</dt>
            <dd className="text-muted-foreground">{item.eligibility}</dd>
          </div>
        </dl>
        {item.whatYouGet.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {item.whatYouGet.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        ) : null}
        {item.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-secondary px-2 py-1 text-xs">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          Mentor and duration
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-navy">Mentor</dt>
            <dd className="text-muted-foreground">{item.organiser}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Duration</dt>
            <dd className="text-muted-foreground">{item.duration}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
