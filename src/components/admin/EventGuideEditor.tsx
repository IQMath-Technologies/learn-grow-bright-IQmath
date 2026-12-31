import { useState } from "react";
import { toast } from "sonner";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { AdminField } from "@/components/admin/AdminField";
import {
  AgendaEditor,
  FieldRulesEditor,
  JudgingEditor,
  PeopleEditor,
  PrizeEditor,
  ProblemEditor,
  SponsorEditor,
} from "@/components/admin/EventGuideCollections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCatalog } from "@/lib/catalog-context";
import type { CatalogItem } from "@/lib/catalog";
import { eventGuideFor, judgingTotal, type EventGuide } from "@/lib/event-guide";

function lines(value: string) {
  return value
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function EventGuideEditor({ item }: { item: CatalogItem }) {
  const { content, contentOverrides, ready, saveContent } = useCatalog();
  const [guide, setGuide] = useState<EventGuide | null>(null);

  if (!ready) {
    return <LinesPlaceholder />;
  }

  const current = guide ?? eventGuideFor(item.slug, item, content.eventGuides);
  const update = (next: (value: EventGuide) => EventGuide) => {
    setGuide((prev) => next(prev ?? current));
  };

  const save = () => {
    saveContent({
      ...contentOverrides,
      eventGuides: { ...contentOverrides.eventGuides, [item.slug]: current },
    });
    setGuide(current);
    toast.success("Event structure saved.");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <div>
        <h2 className="text-xl font-semibold text-navy">Event structure</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Listing name, image, dates, seats and pricing stay in the form above. Save this section to update the public
          event page, registration rules and learner workspace.
        </p>
      </div>

      <AdminField label="About">
        <Textarea value={current.about} onChange={(event) => update((value) => ({ ...value, about: event.target.value }))} />
      </AdminField>
      <AdminField label="Objectives">
        <Textarea
          value={current.objectives}
          onChange={(event) => update((value) => ({ ...value, objectives: event.target.value }))}
        />
      </AdminField>
      <AdminField label="What participants learn">
        <Textarea
          value={current.learnings.join("\n")}
          onChange={(event) => update((value) => ({ ...value, learnings: lines(event.target.value) }))}
        />
      </AdminField>
      <AdminField label="Takeaways">
        <Textarea
          value={current.takeaways.join("\n")}
          onChange={(event) => update((value) => ({ ...value, takeaways: lines(event.target.value) }))}
        />
      </AdminField>
      <AdminField label="Why attend">
        <Textarea
          value={current.whyAttend}
          onChange={(event) => update((value) => ({ ...value, whyAttend: event.target.value }))}
        />
      </AdminField>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Start time">
          <Input
            value={current.startTime}
            onChange={(event) => update((value) => ({ ...value, startTime: event.target.value }))}
          />
        </AdminField>
        <AdminField label="End time">
          <Input
            value={current.endTime}
            onChange={(event) => update((value) => ({ ...value, endTime: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Venue">
          <Input value={current.venue} onChange={(event) => update((value) => ({ ...value, venue: event.target.value }))} />
        </AdminField>
        <AdminField label="Platform">
          <Input
            value={current.platform}
            onChange={(event) => update((value) => ({ ...value, platform: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Language">
          <Input
            value={current.language}
            onChange={(event) => update((value) => ({ ...value, language: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Audience">
          <Input
            value={current.audience}
            onChange={(event) => update((value) => ({ ...value, audience: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Maximum participants">
          <Input
            value={String(current.maxParticipants)}
            onChange={(event) => update((value) => ({ ...value, maxParticipants: Number(event.target.value) || 0 }))}
          />
        </AdminField>
        <AdminField label="Registration deadline">
          <Input
            value={current.deadline}
            onChange={(event) => update((value) => ({ ...value, deadline: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Timezone">
          <Input
            value={current.timezone}
            onChange={(event) => update((value) => ({ ...value, timezone: event.target.value }))}
          />
        </AdminField>
        {item.kind === "hackathon" ? (
          <AdminField label="Submission deadline">
            <Input
              value={current.submissionDeadline}
              onChange={(event) => update((value) => ({ ...value, submissionDeadline: event.target.value }))}
            />
          </AdminField>
        ) : null}
      </div>

      <AdminField label="Eligibility">
        <Textarea
          value={current.eligibility}
          onChange={(event) => update((value) => ({ ...value, eligibility: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Qualifications">
        <Textarea
          value={current.qualifications}
          onChange={(event) => update((value) => ({ ...value, qualifications: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Knowledge">
        <Textarea
          value={current.knowledge}
          onChange={(event) => update((value) => ({ ...value, knowledge: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Prerequisites">
        <Textarea
          value={current.prerequisites}
          onChange={(event) => update((value) => ({ ...value, prerequisites: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Tools">
        <Textarea value={current.tools} onChange={(event) => update((value) => ({ ...value, tools: event.target.value }))} />
      </AdminField>
      <AdminField label="Equipment">
        <Textarea
          value={current.equipment}
          onChange={(event) => update((value) => ({ ...value, equipment: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Benefits">
        <Textarea
          value={current.benefits.join("\n")}
          onChange={(event) => update((value) => ({ ...value, benefits: lines(event.target.value) }))}
        />
      </AdminField>
      <AdminField label="Certificate">
        <Textarea
          value={current.certificate}
          onChange={(event) => update((value) => ({ ...value, certificate: event.target.value }))}
        />
      </AdminField>
      <AdminField label="Rules">
        <Textarea
          value={current.rules.join("\n")}
          onChange={(event) => update((value) => ({ ...value, rules: lines(event.target.value) }))}
        />
      </AdminField>

      {item.kind === "campus" ? (
        <>
          <AdminField label="College rule">
            <Textarea
              value={current.collegeRule}
              onChange={(event) => update((value) => ({ ...value, collegeRule: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Verification">
            <Textarea
              value={current.verification}
              onChange={(event) => update((value) => ({ ...value, verification: event.target.value }))}
            />
          </AdminField>
          <AdminField label="Leaderboard rule">
            <Textarea
              value={current.leaderboardRule}
              onChange={(event) => update((value) => ({ ...value, leaderboardRule: event.target.value }))}
            />
          </AdminField>
        </>
      ) : null}

      {item.kind === "hackathon" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminField label="Participation">
            <select
              className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
              value={current.participation}
              onChange={(event) => {
                const participation = event.target.value;
                if (participation !== "individual" && participation !== "team" && participation !== "both") return;
                update((value) => ({ ...value, participation }));
              }}
            >
              <option value="individual">individual</option>
              <option value="team">team</option>
              <option value="both">both</option>
            </select>
          </AdminField>
          <AdminField label="Minimum team size">
            <Input
              value={String(current.minTeam)}
              onChange={(event) => update((value) => ({ ...value, minTeam: Number(event.target.value) || 1 }))}
            />
          </AdminField>
          <AdminField label="Maximum team size">
            <Input
              value={String(current.maxTeam)}
              onChange={(event) => update((value) => ({ ...value, maxTeam: Number(event.target.value) || 1 }))}
            />
          </AdminField>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Contact name">
          <Input
            value={current.contactName}
            onChange={(event) => update((value) => ({ ...value, contactName: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Contact email">
          <Input
            value={current.contactEmail}
            onChange={(event) => update((value) => ({ ...value, contactEmail: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Contact phone">
          <Input
            value={current.contactPhone}
            onChange={(event) => update((value) => ({ ...value, contactPhone: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Contact website">
          <Input
            value={current.contactWebsite}
            onChange={(event) => update((value) => ({ ...value, contactWebsite: event.target.value }))}
          />
        </AdminField>
      </div>

      {item.kind === "workshop" ? (
        <AgendaEditor title="Agenda" items={current.agenda} onChange={(agenda) => update((value) => ({ ...value, agenda }))} />
      ) : null}
      {item.kind === "competition" || item.kind === "campus" ? (
        <AgendaEditor title="Rounds" items={current.rounds} onChange={(rounds) => update((value) => ({ ...value, rounds }))} />
      ) : null}
      {item.kind !== "workshop" ? (
        <AgendaEditor
          title="Schedule"
          items={current.schedule}
          onChange={(schedule) => update((value) => ({ ...value, schedule }))}
        />
      ) : null}
      <PeopleEditor people={current.people} onChange={(people) => update((value) => ({ ...value, people }))} />
      {item.kind !== "workshop" ? (
        <PrizeEditor prizes={current.prizes} onChange={(prizes) => update((value) => ({ ...value, prizes }))} />
      ) : null}
      {item.kind === "hackathon" ? (
        <>
          <ProblemEditor
            problems={current.problems}
            onChange={(problems) => update((value) => ({ ...value, problems }))}
          />
          <JudgingEditor judging={current.judging} onChange={(judging) => update((value) => ({ ...value, judging }))} />
          <p className="text-sm text-muted-foreground">Judging weights total {judgingTotal(current)}%.</p>
          <SponsorEditor
            sponsors={current.sponsors}
            onChange={(sponsors) => update((value) => ({ ...value, sponsors }))}
          />
        </>
      ) : null}

      <FieldRulesEditor
        rules={current.fieldRules}
        onChange={(fieldRules) => update((value) => ({ ...value, fieldRules }))}
      />

      <Button type="button" className="rounded-full" onClick={save}>
        Save event structure
      </Button>
    </div>
  );
}
