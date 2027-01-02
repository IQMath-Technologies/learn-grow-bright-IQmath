import type { ContentPageData } from "@/lib/page-content";

/** A page of plain text: the title, then each heading beside its text. */
export function ContentPage({ page }: { page: ContentPageData }) {
  return (
    <article className="container-page py-8 lg:py-12">
      <TextPageTitle title={page.title} intro={page.intro} />
      <div className="mt-8 divide-y divide-border border-y border-border lg:mt-12">
        {page.sections.map((section) => (
          <section key={section.heading} className="grid gap-2 py-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12 lg:py-8">
            <h2 className="text-lg font-semibold text-balance text-navy lg:text-xl">{section.heading}</h2>
            <p className="max-w-[36rem] text-pretty text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}

export function TextPageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <header>
      <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
      {intro ? <p className="mt-3 max-w-[36rem] text-pretty text-muted-foreground lg:text-lg">{intro}</p> : null}
    </header>
  );
}
