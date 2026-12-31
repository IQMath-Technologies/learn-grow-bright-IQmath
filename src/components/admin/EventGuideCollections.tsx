import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  EventAgendaItem,
  EventGuide,
  EventJudgeWeight,
  EventPerson,
  EventPrize,
  EventProblem,
  EventSponsor,
  FieldRule,
} from "@/lib/event-guide";
import { defaultFieldRules } from "@/lib/event-guide";

function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function AgendaEditor({
  title,
  items,
  onChange,
}: {
  title: string;
  items: EventAgendaItem[];
  onChange: (items: EventAgendaItem[]) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...items, { id: newId("item"), title: "", when: "", detail: "" }])}
        >
          Add item
        </Button>
      </div>
      {items.map((entry, index) => (
        <div key={entry.id} className="space-y-2 rounded-xl border border-border p-4">
          <AdminField label="Title">
            <Input
              value={entry.title}
              onChange={(event) =>
                onChange(items.map((row, rowIndex) => (rowIndex === index ? { ...row, title: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="When">
            <Input
              value={entry.when}
              onChange={(event) =>
                onChange(items.map((row, rowIndex) => (rowIndex === index ? { ...row, when: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Detail">
            <Textarea
              value={entry.detail}
              onChange={(event) =>
                onChange(items.map((row, rowIndex) => (rowIndex === index ? { ...row, detail: event.target.value } : row)))
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(items.filter((_, rowIndex) => rowIndex !== index))}>
            Remove item
          </Button>
        </div>
      ))}
    </section>
  );
}

export function PeopleEditor({
  people,
  onChange,
}: {
  people: EventPerson[];
  onChange: (people: EventPerson[]) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">People</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange([
              ...people,
              {
                id: newId("person"),
                name: "",
                designation: "",
                organisation: "",
                photo: "/topics/ananya-shah.jpg",
                experience: "",
                expertise: "",
                link: "",
              },
            ])
          }
        >
          Add person
        </Button>
      </div>
      {people.map((person, index) => (
        <div key={person.id} className="grid gap-2 rounded-xl border border-border p-4 sm:grid-cols-2">
          <AdminField label="Name">
            <Input
              value={person.name}
              onChange={(event) =>
                onChange(people.map((row, rowIndex) => (rowIndex === index ? { ...row, name: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Designation">
            <Input
              value={person.designation}
              onChange={(event) =>
                onChange(
                  people.map((row, rowIndex) => (rowIndex === index ? { ...row, designation: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Organisation">
            <Input
              value={person.organisation}
              onChange={(event) =>
                onChange(
                  people.map((row, rowIndex) => (rowIndex === index ? { ...row, organisation: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Photo URL">
            <Input
              value={person.photo}
              onChange={(event) =>
                onChange(people.map((row, rowIndex) => (rowIndex === index ? { ...row, photo: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Experience" className="sm:col-span-2">
            <Textarea
              value={person.experience}
              onChange={(event) =>
                onChange(
                  people.map((row, rowIndex) => (rowIndex === index ? { ...row, experience: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Expertise">
            <Input
              value={person.expertise}
              onChange={(event) =>
                onChange(people.map((row, rowIndex) => (rowIndex === index ? { ...row, expertise: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Profile link">
            <Input
              value={person.link}
              onChange={(event) =>
                onChange(people.map((row, rowIndex) => (rowIndex === index ? { ...row, link: event.target.value } : row)))
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(people.filter((_, rowIndex) => rowIndex !== index))}>
            Remove person
          </Button>
        </div>
      ))}
    </section>
  );
}

export function PrizeEditor({ prizes, onChange }: { prizes: EventPrize[]; onChange: (prizes: EventPrize[]) => void }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">Prizes</h3>
        <Button type="button" variant="outline" onClick={() => onChange([...prizes, { id: newId("prize"), place: "", detail: "" }])}>
          Add prize
        </Button>
      </div>
      {prizes.map((prize, index) => (
        <div key={prize.id} className="grid gap-2 rounded-xl border border-border p-4 sm:grid-cols-2">
          <AdminField label="Place">
            <Input
              value={prize.place}
              onChange={(event) =>
                onChange(prizes.map((row, rowIndex) => (rowIndex === index ? { ...row, place: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Detail">
            <Input
              value={prize.detail}
              onChange={(event) =>
                onChange(prizes.map((row, rowIndex) => (rowIndex === index ? { ...row, detail: event.target.value } : row)))
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(prizes.filter((_, rowIndex) => rowIndex !== index))}>
            Remove prize
          </Button>
        </div>
      ))}
    </section>
  );
}

export function ProblemEditor({
  problems,
  onChange,
}: {
  problems: EventProblem[];
  onChange: (problems: EventProblem[]) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">Problem statements</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange([
              ...problems,
              {
                id: newId("problem"),
                title: "",
                domain: "",
                description: "",
                expected: "",
                constraints: "",
                criteria: "",
                resources: "",
              },
            ])
          }
        >
          Add problem
        </Button>
      </div>
      {problems.map((problem, index) => (
        <div key={problem.id} className="space-y-2 rounded-xl border border-border p-4">
          <AdminField label="Title">
            <Input
              value={problem.title}
              onChange={(event) =>
                onChange(problems.map((row, rowIndex) => (rowIndex === index ? { ...row, title: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Domain">
            <Input
              value={problem.domain}
              onChange={(event) =>
                onChange(problems.map((row, rowIndex) => (rowIndex === index ? { ...row, domain: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Description">
            <Textarea
              value={problem.description}
              onChange={(event) =>
                onChange(
                  problems.map((row, rowIndex) => (rowIndex === index ? { ...row, description: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Expected solution">
            <Textarea
              value={problem.expected}
              onChange={(event) =>
                onChange(problems.map((row, rowIndex) => (rowIndex === index ? { ...row, expected: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Constraints">
            <Textarea
              value={problem.constraints}
              onChange={(event) =>
                onChange(
                  problems.map((row, rowIndex) => (rowIndex === index ? { ...row, constraints: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Evaluation">
            <Textarea
              value={problem.criteria}
              onChange={(event) =>
                onChange(problems.map((row, rowIndex) => (rowIndex === index ? { ...row, criteria: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Resources">
            <Textarea
              value={problem.resources}
              onChange={(event) =>
                onChange(problems.map((row, rowIndex) => (rowIndex === index ? { ...row, resources: event.target.value } : row)))
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(problems.filter((_, rowIndex) => rowIndex !== index))}>
            Remove problem
          </Button>
        </div>
      ))}
    </section>
  );
}

export function JudgingEditor({
  judging,
  onChange,
}: {
  judging: EventJudgeWeight[];
  onChange: (judging: EventJudgeWeight[]) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">Judging weights</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...judging, { id: newId("judge"), name: "", weight: 0 }])}
        >
          Add criterion
        </Button>
      </div>
      {judging.map((entry, index) => (
        <div key={entry.id} className="grid gap-2 rounded-xl border border-border p-4 sm:grid-cols-2">
          <AdminField label="Criterion">
            <Input
              value={entry.name}
              onChange={(event) =>
                onChange(judging.map((row, rowIndex) => (rowIndex === index ? { ...row, name: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Weight">
            <Input
              value={String(entry.weight)}
              onChange={(event) =>
                onChange(
                  judging.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, weight: Number(event.target.value) || 0 } : row,
                  ),
                )
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(judging.filter((_, rowIndex) => rowIndex !== index))}>
            Remove criterion
          </Button>
        </div>
      ))}
    </section>
  );
}

export function SponsorEditor({
  sponsors,
  onChange,
}: {
  sponsors: EventSponsor[];
  onChange: (sponsors: EventSponsor[]) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-navy">Sponsors</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...sponsors, { id: newId("sponsor"), name: "", category: "", detail: "" }])}
        >
          Add sponsor
        </Button>
      </div>
      {sponsors.map((sponsor, index) => (
        <div key={sponsor.id} className="grid gap-2 rounded-xl border border-border p-4 sm:grid-cols-2">
          <AdminField label="Name">
            <Input
              value={sponsor.name}
              onChange={(event) =>
                onChange(sponsors.map((row, rowIndex) => (rowIndex === index ? { ...row, name: event.target.value } : row)))
              }
            />
          </AdminField>
          <AdminField label="Category">
            <Input
              value={sponsor.category}
              onChange={(event) =>
                onChange(
                  sponsors.map((row, rowIndex) => (rowIndex === index ? { ...row, category: event.target.value } : row)),
                )
              }
            />
          </AdminField>
          <AdminField label="Detail" className="sm:col-span-2">
            <Textarea
              value={sponsor.detail}
              onChange={(event) =>
                onChange(sponsors.map((row, rowIndex) => (rowIndex === index ? { ...row, detail: event.target.value } : row)))
              }
            />
          </AdminField>
          <Button type="button" variant="outline" onClick={() => onChange(sponsors.filter((_, rowIndex) => rowIndex !== index))}>
            Remove sponsor
          </Button>
        </div>
      ))}
    </section>
  );
}

function isFieldRule(value: string): value is FieldRule {
  return value === "required" || value === "optional" || value === "hidden";
}

export function FieldRulesEditor({
  rules,
  onChange,
}: {
  rules: EventGuide["fieldRules"];
  onChange: (rules: EventGuide["fieldRules"]) => void;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-navy">Registration field rules</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.keys(defaultFieldRules).map((key) => (
          <AdminField key={key} label={key}>
            <select
              className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
              value={rules[key] ?? defaultFieldRules[key]}
              onChange={(event) => {
                if (!isFieldRule(event.target.value)) return;
                onChange({ ...rules, [key]: event.target.value });
              }}
            >
              <option value="required">required</option>
              <option value="optional">optional</option>
              <option value="hidden">hidden</option>
            </select>
          </AdminField>
        ))}
      </div>
    </section>
  );
}
