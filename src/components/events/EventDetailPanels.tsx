import type { ReactNode } from "react";

import { FactGrid, PersonRow, StepList, textLink } from "@/components/common/DetailParts";
import { ItemSection } from "@/components/practice/ItemPage";
import type { CatalogItem } from "@/lib/catalog";
import { listingDate } from "@/lib/catalog-index";
import type { EventGuide } from "@/lib/event-guide";
import { judgingTotal } from "@/lib/event-guide";
import { pricesPublic } from "@/lib/plans";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ItemSection title={title}>
      <div className="space-y-3">{children}</div>
    </ItemSection>
  );
}

function AgendaList({ items }: { items: EventGuide["agenda"] }) {
  if (items.length === 0) return <p>The schedule will appear here after the organiser publishes it.</p>;
  return <StepList steps={items} />;
}

function PeopleList({ people }: { people: EventGuide["people"] }) {
  return (
    <div className="space-y-8">
      {people.map((person) => (
        <PersonRow
          key={person.id}
          image={person.photo || "/topics/ananya-shah.jpg"}
          name={person.name}
          role={person.designation}
        >
          <p>{person.organisation}</p>
          {person.experience ? <p className="mt-1">{person.experience}</p> : null}
          {person.expertise ? <p>{person.expertise}</p> : null}
          {person.link ? (
            <a href={person.link} className={textLink}>
              Profile
            </a>
          ) : null}
        </PersonRow>
      ))}
    </div>
  );
}

export function EventDetailPanels({
  item,
  guide,
  tab,
}: {
  item: CatalogItem;
  guide: EventGuide;
  tab: string;
}) {
  if (tab === "Overview") {
    return (
      <>
        <Block title={item.kind === "hackathon" ? "About the hackathon" : "About this event"}>
          <p>{guide.about}</p>
          <p>
            <span className="font-medium text-navy">Objectives: </span>
            {guide.objectives}
          </p>
          {item.kind === "hackathon" && guide.problems[0] ? (
            <p>
              <span className="font-medium text-navy">Problem focus: </span>
              {guide.problems[0].description}
            </p>
          ) : null}
        </Block>
        <Block title={item.kind === "workshop" ? "What you will learn" : "What this event covers"}>
          <ul className="list-disc space-y-2 pl-5">
            {guide.learnings.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </Block>
        <Block title="Key takeaways">
          <ul className="list-disc space-y-2 pl-5">
            {guide.takeaways.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </Block>
        <Block title="Why attend">
          <p>{guide.whyAttend}</p>
        </Block>
      </>
    );
  }

  if (tab === "Information" || tab === "Details" || tab === "League") {
    const facts: [string, ReactNode][] = [
      ["Starts", `${item.startsOn ? listingDate(item.startsOn) : "To be announced"}, ${guide.startTime}`],
      ["Ends", `${listingDate(item.endsOn ?? item.startsOn ?? "To be announced")}, ${guide.endTime}`],
      ["Duration", item.duration],
      [
        "Mode",
        <span key="mode" className="capitalize">
          {item.mode}
        </span>,
      ],
      ["Venue or platform", `${guide.venue}. ${guide.platform}`],
      ["Language", guide.language],
      ["Audience", guide.audience],
      ["Level", item.level],
      ["Maximum participants", guide.maxParticipants],
      ["Registration deadline", `${listingDate(guide.deadline)} (${guide.timezone})`],
    ];
    if (item.kind === "hackathon") facts.push(["Submission deadline", listingDate(guide.submissionDeadline)]);
    if (item.kind === "campus") facts.push(["College rule", guide.collegeRule]);
    return (
      <Block title={tab === "League" ? "League format" : "Event information"}>
        <FactGrid facts={facts} />
      </Block>
    );
  }

  if (tab === "Agenda" || tab === "Schedule") {
    return (
      <Block title={tab}>
        <AgendaList items={tab === "Agenda" ? guide.agenda : guide.schedule.length > 0 ? guide.schedule : guide.agenda} />
      </Block>
    );
  }

  if (tab === "Trainer" || tab === "Mentors") {
    return (
      <Block title={tab === "Trainer" ? "Trainer" : "Mentors and judges"}>
        <PeopleList people={guide.people} />
      </Block>
    );
  }

  if (tab === "Eligibility") {
    return (
      <Block title="Eligibility and requirements">
        <p>{guide.eligibility}</p>
        <p>{guide.qualifications}</p>
        <p>{guide.knowledge}</p>
        <p>{guide.prerequisites}</p>
        <p>{guide.tools}</p>
        <p>{guide.equipment}</p>
        {item.kind === "campus" ? <p>{guide.verification}</p> : null}
      </Block>
    );
  }

  if (tab === "Benefits" || tab === "Prizes") {
    return (
      <Block title={tab}>
        <p>{guide.certificate}</p>
        <ul className="list-disc space-y-2 pl-5">
          {guide.benefits.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
        {guide.prizes.map((prize) => (
          <p key={prize.id}>
            <span className="font-medium text-navy">{prize.place}: </span>
            {prize.detail}
          </p>
        ))}
      </Block>
    );
  }

  if (tab === "Rounds") {
    return (
      <Block title="Rounds">
        <AgendaList items={guide.rounds} />
      </Block>
    );
  }

  if (tab === "Rules") {
    return (
      <Block title="Rules">
        <ul className="list-disc space-y-2 pl-5">
          {guide.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        {item.kind === "hackathon" ? (
          <p>
            Team size: {guide.minTeam} to {guide.maxTeam}.
          </p>
        ) : null}
      </Block>
    );
  }

  if (tab === "Problems") {
    return (
      <Block title="Problem statements">
        <div className="divide-y divide-border border-y border-border">
          {guide.problems.map((problem) => (
            <article key={problem.id} className="space-y-4 py-6">
              <div>
                <h3 className="text-lg font-semibold text-navy">{problem.title}</h3>
                <p className="text-sm">{problem.domain}</p>
                <p className="mt-2">{problem.description}</p>
              </div>
              <FactGrid
                facts={[
                  ["Expected", problem.expected],
                  ["Constraints", problem.constraints],
                  ["Evaluation", problem.criteria],
                  ["Resources", problem.resources],
                ]}
              />
            </article>
          ))}
        </div>
      </Block>
    );
  }

  if (tab === "Judging") {
    return (
      <Block title="Evaluation criteria">
        <p>Weights total {judgingTotal(guide)}%.</p>
        <dl className="divide-y divide-border border-y border-border">
          {guide.judging.map((entry) => (
            <div key={entry.id} className="flex justify-between gap-4 py-3">
              <dt>{entry.name}</dt>
              <dd className="font-medium text-navy">{entry.weight}%</dd>
            </div>
          ))}
        </dl>
      </Block>
    );
  }

  if (tab === "Sponsors") {
    return (
      <Block title="Sponsors and partners">
        {guide.sponsors.length === 0 ? <p>Sponsor details will appear here when they are confirmed.</p> : null}
        {guide.sponsors.map((sponsor) => (
          <p key={sponsor.id}>
            <span className="font-medium text-navy">{sponsor.name}</span>, {sponsor.category}. {sponsor.detail}
          </p>
        ))}
      </Block>
    );
  }

  if (tab === "Leaderboard") {
    return (
      <Block title="Leaderboard rules">
        <p>{guide.leaderboardRule}</p>
      </Block>
    );
  }

  if (tab === "FAQs") {
    return (
      <Block title="Common questions">
        <dl className="divide-y divide-border border-y border-border">
          {item.faqs.map((faq) => (
            <div key={faq.q} className="py-4">
              <dt className="font-semibold text-navy">{faq.q}</dt>
              <dd className="mt-1">{faq.a}</dd>
            </div>
          ))}
        </dl>
        <p>Attendance and certificate rules are listed with the event benefits.</p>
        {pricesPublic ? <p>Refunds follow the IQmath refund policy for paid events.</p> : null}
      </Block>
    );
  }

  if (tab === "Contact") {
    return (
      <Block title="Contact">
        <p>{guide.contactName}</p>
        <p>{guide.contactEmail}</p>
        <p>{guide.contactPhone}</p>
        <p>{guide.contactWebsite}</p>
      </Block>
    );
  }

  return null;
}
