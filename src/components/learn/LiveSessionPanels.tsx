import { FactGrid, PersonRow, StepList, TagList, textLink } from "@/components/common/DetailParts";
import { ItemSection } from "@/components/practice/ItemPage";
import type { CatalogItem } from "@/lib/catalog";
import { listingDate } from "@/lib/catalog-index";
import { authorImageFor, type LiveSessionGuide } from "@/lib/live-session";
import { priceText } from "@/lib/plans";

export function LiveSessionDetailsPanel({ item }: { item: CatalogItem }) {
  return (
    <>
      <ItemSection title="About the live session">
        <p>{item.description}</p>
        {item.whatYouGet.length > 0 ? (
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {item.whatYouGet.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        ) : null}
        <TagList tags={item.tags} />
      </ItemSection>
      <ItemSection title="Session details">
        <FactGrid
          facts={[
            ["Course name", item.title],
            ["Duration", item.duration],
            ["Price", priceText(item.priceInr)],
            ["Level", item.level],
            ["Starts", item.startsOn ? listingDate(item.startsOn) : "Date to be announced"],
            ["Seats left", item.seatsLeft ?? "Open"],
            ["Eligibility", item.eligibility],
            ["Mode", <span key="mode" className="capitalize">{item.mode}</span>],
          ]}
        />
      </ItemSection>
    </>
  );
}

export function LiveAuthorPanel({ item }: { item: CatalogItem }) {
  return (
    <ItemSection title="Author">
      <PersonRow
        image={authorImageFor(item)}
        name={item.organiser}
        role={item.authorTitle?.trim() || "Live session author"}
      >
        <p>{item.authorBio?.trim() || `${item.organiser} leads this live session.`}</p>
      </PersonRow>
    </ItemSection>
  );
}

export function LiveStructurePanel({ guide }: { guide: LiveSessionGuide }) {
  return (
    <>
      <ItemSection title="Live session agenda">
        {guide.agenda.length === 0 ? (
          <p>The agenda for this live session will appear here.</p>
        ) : (
          <StepList
            steps={guide.agenda.map((entry, index) => ({ ...entry, when: entry.when || `Part ${index + 1}` }))}
          />
        )}
      </ItemSection>
      <ItemSection title="Session structure">
        {guide.modules.length === 0 ? (
          <p>The structure for this live session will appear here.</p>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {guide.modules.map((module) => (
              <article key={module.id} className="py-5">
                <h3 className="text-lg font-semibold text-navy">{module.title}</h3>
                <p className="mt-1">{module.summary}</p>
                {module.topics.length > 0 ? (
                  <ul className="mt-4 space-y-3">
                    {module.topics.map((topic) => (
                      <li key={topic.id}>
                        <p className="font-medium text-navy">{topic.title}</p>
                        <p>{topic.detail}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </ItemSection>
      <ItemSection title="Reference notes">
        {guide.notes.length === 0 ? (
          <p>Notes for this live session will appear here.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {guide.notes.map((note) => (
              <li key={note.id} className="py-4">
                <h3 className="font-semibold text-navy">{note.title}</h3>
                <p className="mt-1">{note.body}</p>
                {note.link.trim() ? (
                  <a href={note.link} className={textLink}>
                    Open reference
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </ItemSection>
    </>
  );
}
