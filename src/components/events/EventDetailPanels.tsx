import type { ReactNode } from "react";

import type { CatalogItem } from "@/lib/catalog";
import type { EventGuide } from "@/lib/event-guide";
import { judgingTotal } from "@/lib/event-guide";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
        <span className="h-5 w-1 rounded-full bg-primary" />
        {title}
      </h2>
      <div className="mt-3 space-y-2 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}

function AgendaList({ items }: { items: EventGuide["agenda"] }) {
  if (items.length === 0) return <p>The schedule will appear here after the organiser publishes it.</p>;
  return (
    <ol className="space-y-3">
      {items.map((entry) => (
        <li key={entry.id} className="rounded-xl border border-border p-3">
          <p className="text-xs font-semibold uppercase text-primary">{entry.when}</p>
          <p className="mt-1 font-semibold text-navy">{entry.title}</p>
          <p className="mt-1">{entry.detail}</p>
        </li>
      ))}
    </ol>
  );
}

function PeopleList({ people }: { people: EventGuide["people"] }) {
  return (
    <div className="space-y-3">
      {people.map((person) => (
        <article key={person.id} className="flex gap-3 rounded-xl border border-border p-3">
          <img src={person.photo || "/topics/ananya-shah.jpg"} alt="" className="size-16 rounded-2xl object-cover" />
          <div>
            <p className="font-semibold text-navy">{person.name}</p>
            <p className="text-primary">{person.designation}</p>
            <p>{person.organisation}</p>
            {person.experience ? <p className="mt-1">{person.experience}</p> : null}
            {person.expertise ? <p>{person.expertise}</p> : null}
            {person.link ? (
              <a href={person.link} className="font-semibold text-primary">
                Profile
              </a>
            ) : null}
          </div>
        </article>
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
          <ul className="list-disc space-y-1 pl-5">
            {guide.learnings.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </Block>
        <Block title="Key takeaways">
          <ul className="list-disc space-y-1 pl-5">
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
    return (
      <Block title={tab === "League" ? "League format" : "Event information"}>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="font-medium text-navy">Starts</dt>
            <dd>{item.startsOn ?? "To be announced"} · {guide.startTime}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Ends</dt>
            <dd>{item.endsOn ?? item.startsOn ?? "To be announced"} · {guide.endTime}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Duration</dt>
            <dd>{item.duration}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Mode</dt>
            <dd className="capitalize">{item.mode}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Venue or platform</dt>
            <dd>
              {guide.venue}. {guide.platform}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Language</dt>
            <dd>{guide.language}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Audience</dt>
            <dd>{guide.audience}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Level</dt>
            <dd>{item.level}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Maximum participants</dt>
            <dd>{guide.maxParticipants}</dd>
          </div>
          <div>
            <dt className="font-medium text-navy">Registration deadline</dt>
            <dd>
              {guide.deadline} ({guide.timezone})
            </dd>
          </div>
          {item.kind === "hackathon" ? (
            <div>
              <dt className="font-medium text-navy">Submission deadline</dt>
              <dd>{guide.submissionDeadline}</dd>
            </div>
          ) : null}
          {item.kind === "campus" ? (
            <div>
              <dt className="font-medium text-navy">College rule</dt>
              <dd>{guide.collegeRule}</dd>
            </div>
          ) : null}
        </dl>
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
        <ul className="list-disc space-y-1 pl-5">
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
        <ul className="list-disc space-y-1 pl-5">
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
        {guide.problems.map((problem) => (
          <article key={problem.id} className="rounded-xl border border-border p-3">
            <p className="text-xs font-semibold uppercase text-primary">{problem.domain}</p>
            <h3 className="font-semibold text-navy">{problem.title}</h3>
            <p className="mt-1">{problem.description}</p>
            <p className="mt-1">Expected: {problem.expected}</p>
            <p>Constraints: {problem.constraints}</p>
            <p>Evaluation: {problem.criteria}</p>
            <p>Resources: {problem.resources}</p>
          </article>
        ))}
      </Block>
    );
  }

  if (tab === "Judging") {
    return (
      <Block title="Evaluation criteria">
        <p>Weights total {judgingTotal(guide)}%.</p>
        {guide.judging.map((entry) => (
          <p key={entry.id}>
            {entry.name}: {entry.weight}%
          </p>
        ))}
      </Block>
    );
  }

  if (tab === "Sponsors") {
    return (
      <Block title="Sponsors and partners">
        {guide.sponsors.length === 0 ? <p>Sponsor details will appear here when they are confirmed.</p> : null}
        {guide.sponsors.map((sponsor) => (
          <p key={sponsor.id}>
            <span className="font-medium text-navy">{sponsor.name}</span> · {sponsor.category}. {sponsor.detail}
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
      <Block title="FAQs">
        {item.faqs.map((faq) => (
          <div key={faq.q}>
            <p className="font-medium text-navy">{faq.q}</p>
            <p>{faq.a}</p>
          </div>
        ))}
        <p>Attendance and certificate rules are listed with the event benefits.</p>
        <p>Refunds follow the IQmath refund policy for paid events.</p>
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
