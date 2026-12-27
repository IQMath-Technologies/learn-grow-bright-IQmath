import type { CatalogItem } from "@/lib/catalog";
import { authorImageFor, type LiveSessionGuide } from "@/lib/live-session";

export function LiveSessionDetailsPanel({ item }: { item: CatalogItem }) {
  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          About the live session
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
        <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <span className="h-5 w-1 rounded-full bg-primary" />
          Session details
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-navy">Course name</dt>
            <dd className="text-muted-foreground">{item.title}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Duration</dt>
            <dd className="text-muted-foreground">{item.duration}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Pricing</dt>
            <dd className="text-muted-foreground">{item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Level</dt>
            <dd className="text-muted-foreground">{item.level}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Starts</dt>
            <dd className="text-muted-foreground">{item.startsOn ?? "Date to be announced"}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Seats left</dt>
            <dd className="text-muted-foreground">{item.seatsLeft ?? "Open"}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Eligibility</dt>
            <dd className="text-muted-foreground">{item.eligibility}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Mode</dt>
            <dd className="capitalize text-muted-foreground">{item.mode}</dd>
          </div>
        </dl>
        {item.whatYouGet.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {item.whatYouGet.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </>
  );
}

export function LiveAuthorPanel({ item }: { item: CatalogItem }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
        <span className="h-5 w-1 rounded-full bg-primary" />
        Author
      </h2>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        <img
          src={authorImageFor(item)}
          alt={item.organiser}
          className="size-20 shrink-0 rounded-2xl object-cover"
        />
        <div className="min-w-0">
          <p className="font-display text-xl font-bold text-navy">{item.organiser}</p>
          <p className="mt-1 text-sm font-medium text-primary">{item.authorTitle?.trim() || "Live session author"}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {item.authorBio?.trim() || `${item.organiser} leads this live session.`}
          </p>
        </div>
      </div>
    </section>
  );
}

export function LiveStructurePanel({ guide }: { guide: LiveSessionGuide }) {
  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold text-navy">Live session agenda</h2>
        {guide.agenda.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">The agenda for this live session will appear here.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {guide.agenda.map((entry, index) => (
              <li key={entry.id} className="rounded-xl border border-border p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {entry.when || `Part ${index + 1}`}
                </p>
                <h3 className="mt-1 font-semibold text-navy">{entry.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{entry.detail}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold text-navy">Session structure</h2>
        {guide.modules.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">The structure for this live session will appear here.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {guide.modules.map((module) => (
              <article key={module.id} className="rounded-xl border border-border p-3">
                <h3 className="font-semibold text-navy">{module.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p>
                {module.topics.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {module.topics.map((topic) => (
                      <li key={topic.id}>
                        <p className="text-sm font-medium text-navy">{topic.title}</p>
                        <p className="text-sm text-muted-foreground">{topic.detail}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold text-navy">Reference notes</h2>
        {guide.notes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Notes for this live session will appear here.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {guide.notes.map((note) => (
              <li key={note.id} className="rounded-xl border border-border p-3">
                <h3 className="font-semibold text-navy">{note.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{note.body}</p>
                {note.link.trim() ? (
                  <p className="mt-2 text-sm">
                    <a href={note.link} className="font-semibold text-primary">
                      Open reference
                    </a>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
