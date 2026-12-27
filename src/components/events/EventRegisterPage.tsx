import { useMemo, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActivity } from "@/lib/activity";
import type { Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor, type FieldRule } from "@/lib/event-guide";
import { eventDetailHref, eventTeamHref, isEventKind } from "@/lib/event-kinds";
import {
  createRegistrationId,
  deadlinePassed,
  nextRegistrationStatus,
  nowMs,
  registrationFor,
  saveRegistration,
  seatsTaken,
} from "@/lib/event-registration";
import { addRegistration } from "@/lib/inbox";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { useEventClient } from "@/lib/use-event-client";

type Answers = Record<string, string>;

function fieldVisible(rule: FieldRule | undefined) {
  return rule !== "hidden";
}

function fieldRequired(rule: FieldRule | undefined) {
  return rule === "required";
}

export function EventRegisterPage({
  item,
  surface = "public",
}: {
  item: CatalogItem | undefined;
  surface?: Surface;
}) {
  const { user } = useSession();
  const { content } = useCatalog();
  const { ready, now, clockReady } = useEventClient();
  const activity = useActivity();
  const pushPath = usePushPath();
  const kind = item && isEventKind(item.kind) ? item.kind : null;
  const [step, setStep] = useState(1);
  const [doneId, setDoneId] = useState("");
  const [answers, setAnswers] = useState<Answers>({});

  const steps = useMemo(() => {
    if (!kind) return [];
    if (kind === "workshop") return ["Personal", "Academic", "Workshop", "Extra", "Confirm"];
    if (kind === "hackathon") return ["Participant", "Type", "Team", "Technical", "Confirm"];
    if (kind === "campus") return ["Personal", "College", "League", "Confirm"];
    return ["Personal", "Academic", "Contest", "Confirm"];
  }, [kind]);

  if (!ready) {
    return <p className="container-page py-8 text-sm text-muted-foreground">Loading registration…</p>;
  }

  if (!item || !kind) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Event not found" note="Open the event listing and try again." />
      </div>
    );
  }

  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const rules = guide.fieldRules;
  const existing = user ? registrationFor(item.id, user.email) : null;

  const setValue = (key: string, value: string) => setAnswers((current) => ({ ...current, [key]: value }));
  const valueOf = (key: string, fallback = "") => answers[key] ?? fallback;

  if (!user) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Sign in to register" note="Registration is saved to your learner account." />
        <div className="mt-4 text-center">
          <Button asChild className="rounded-full">
            <AppLink href={loginPath(eventDetailHref(item, "app") + "/register")}>Login</AppLink>
          </Button>
        </div>
      </div>
    );
  }

  if (existing && !doneId) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Already registered" note={`Registration ID ${existing.id}. Status: ${existing.status}.`} />
        <div className="mt-4 text-center">
          <Button asChild className="rounded-full">
            <AppLink href="/dashboard/registrations">Open my events</AppLink>
          </Button>
        </div>
      </div>
    );
  }

  if (item.status === "ended" || (clockReady && deadlinePassed(guide.deadline, now))) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Registration closed" note="This event is no longer accepting registrations." />
      </div>
    );
  }

  const submit = () => {
    if (deadlinePassed(guide.deadline, nowMs())) {
      toast.error("Registration is closed for this event.");
      return;
    }
    if (registrationFor(item.id, user.email)) {
      toast.error("This email is already registered for the event.");
      return;
    }
    if (!answers["terms"]) {
      toast.error("Accept the terms to submit.");
      return;
    }
    const status = nextRegistrationStatus(item, seatsTaken(item));
    const id = createRegistrationId(kind);
    const record = saveRegistration({
      id,
      listingId: item.id,
      slug: item.slug,
      kind,
      title: item.title,
      userId: user.id,
      name: valueOf("fullName", user.name),
      email: user.email,
      status,
      answers: {
        ...answers,
        fullName: valueOf("fullName", user.name),
        email: user.email,
        college: valueOf("college", user.college),
      },
      createdAt: new Date().toISOString(),
    });
    activity.register(item.id, item.title);
    const college = record.answers["college"];
    const year = record.answers["yearOrRole"];
    const phone = record.answers["mobile"];
    const team = record.answers["teamName"];
    addRegistration({
      listingId: item.id,
      listingKind: item.kind,
      title: item.title,
      name: record.name,
      email: record.email,
      note: `Registration ID ${record.id}`,
      ...(college ? { college } : {}),
      ...(year ? { year } : {}),
      ...(phone ? { phone } : {}),
      ...(team ? { team } : {}),
    });
    setDoneId(record.id);
    toast.success(`Registration saved. ID ${record.id}`);
  };

  if (doneId) {
    return (
      <div className="container-page max-w-2xl py-8">
        <h1 className="font-display text-2xl font-bold text-navy">Registration confirmed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your registration ID is {doneId}. A confirmation is saved in My Events. Email delivery starts when mail is
          connected.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild className="rounded-full">
            <AppLink href="/dashboard/registrations">Open my events</AppLink>
          </Button>
          {kind === "hackathon" ? (
            <Button asChild variant="outline" className="rounded-full">
              <AppLink href={eventTeamHref(item, "app")}>Set up team</AppLink>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => {
              const blob = new Blob(
                [`IQmath registration\nID: ${doneId}\nEvent: ${item.title}\nName: ${user.name}\nEmail: ${user.email}\n`],
                { type: "text/plain" },
              );
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `${doneId}.txt`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download confirmation
          </Button>
        </div>
      </div>
    );
  }

  const last = step === steps.length;

  return (
    <div className="container-page max-w-2xl py-6">
      <p className="text-sm font-semibold text-primary">
        Step {step} of {steps.length}
      </p>
      <h1 className="mt-1 font-display text-2xl font-bold text-navy">
        Register for {item.title}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{steps[step - 1]}</p>
      <form
        className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (last) submit();
          else setStep(step + 1);
        }}
      >
        {kind === "workshop" && step === 1 ? (
          <>
            <Field label="Full name" required={fieldRequired(rules["fullName"])} value={valueOf("fullName", user.name)} onChange={(value) => setValue("fullName", value)} />
            <Field label="Email" value={user.email} readOnly />
            {fieldVisible(rules["mobile"]) ? (
              <Field label="Mobile number" required={fieldRequired(rules["mobile"])} value={valueOf("mobile")} onChange={(value) => setValue("mobile", value)} />
            ) : null}
            {fieldVisible(rules["gender"]) ? (
              <Field label="Gender" required={fieldRequired(rules["gender"])} value={valueOf("gender")} onChange={(value) => setValue("gender", value)} />
            ) : null}
          </>
        ) : null}
        {kind === "workshop" && step === 2 ? (
          <>
            <Field label="College or organisation" required value={valueOf("college", user.college)} onChange={(value) => setValue("college", value)} />
            <Field label="Department" value={valueOf("department")} onChange={(value) => setValue("department", value)} />
            <Field label="Year or role" required value={valueOf("yearOrRole")} onChange={(value) => setValue("yearOrRole", value)} />
            <Field label="Location" value={valueOf("location")} onChange={(value) => setValue("location", value)} />
          </>
        ) : null}
        {kind === "workshop" && step === 3 ? (
          <>
            <Area label="Why do you want to attend?" required value={valueOf("whyAttend")} onChange={(value) => setValue("whyAttend", value)} />
            <Field label="Current skill level" required value={valueOf("skillLevel")} onChange={(value) => setValue("skillLevel", value)} />
            <Area label="Expectations" value={valueOf("expectations")} onChange={(value) => setValue("expectations", value)} />
          </>
        ) : null}
        {kind === "workshop" && step === 4 ? (
          <>
            {item.mode !== "online" ? (
              <Field label="Dietary requirements" value={valueOf("diet")} onChange={(value) => setValue("diet", value)} />
            ) : (
              <p className="text-sm text-muted-foreground">On-site questions stay hidden for this online workshop.</p>
            )}
            <Field label="How did you hear about this workshop?" value={valueOf("heardFrom")} onChange={(value) => setValue("heardFrom", value)} />
          </>
        ) : null}

        {kind === "competition" && step === 1 ? (
          <>
            <Field label="Full name" required value={valueOf("fullName", user.name)} onChange={(value) => setValue("fullName", value)} />
            <Field label="Email" value={user.email} readOnly />
            <Field label="Mobile number" required value={valueOf("mobile")} onChange={(value) => setValue("mobile", value)} />
          </>
        ) : null}
        {kind === "competition" && step === 2 ? (
          <>
            <Field label="College" required value={valueOf("college", user.college)} onChange={(value) => setValue("college", value)} />
            <Field label="Year or role" required value={valueOf("yearOrRole")} onChange={(value) => setValue("yearOrRole", value)} />
            <Field label="Location" value={valueOf("location")} onChange={(value) => setValue("location", value)} />
          </>
        ) : null}
        {kind === "competition" && step === 3 ? (
          <Area label="Confirm you can sit both timed rounds on a laptop or phone" required value={valueOf("whyAttend")} onChange={(value) => setValue("whyAttend", value)} />
        ) : null}

        {kind === "hackathon" && step === 1 ? (
          <>
            <Field label="Full name" required value={valueOf("fullName", user.name)} onChange={(value) => setValue("fullName", value)} />
            <Field label="Email" value={user.email} readOnly />
            <Field label="Mobile number" required value={valueOf("mobile")} onChange={(value) => setValue("mobile", value)} />
            <Field label="College or organisation" required value={valueOf("college", user.college)} onChange={(value) => setValue("college", value)} />
            <Field label="Year or role" required value={valueOf("yearOrRole")} onChange={(value) => setValue("yearOrRole", value)} />
          </>
        ) : null}
        {kind === "hackathon" && step === 2 ? (
          <label className="block text-sm">
            Participation type
            <select
              className="mt-1 h-11 w-full rounded-md border border-input px-2"
              value={valueOf("participation", guide.participation === "individual" ? "individual" : "team")}
              onChange={(event) => setValue("participation", event.target.value)}
            >
              {guide.participation !== "team" ? <option value="individual">Individual</option> : null}
              {guide.participation !== "individual" ? <option value="team">Team</option> : null}
            </select>
          </label>
        ) : null}
        {kind === "hackathon" && step === 3 ? (
          valueOf("participation", "team") === "team" ? (
            <>
              <Field label="Team name" required value={valueOf("teamName")} onChange={(value) => setValue("teamName", value)} />
              <p className="text-sm text-muted-foreground">
                Team size must stay between {guide.minTeam} and {guide.maxTeam}. Invite members after registration.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Individual entry does not need a team.</p>
          )
        ) : null}
        {kind === "hackathon" && step === 4 ? (
          <>
            <Field label="Technical skills" value={valueOf("skills")} onChange={(value) => setValue("skills", value)} />
            <Field label="GitHub" value={valueOf("github")} onChange={(value) => setValue("github", value)} />
          </>
        ) : null}

        {kind === "campus" && step === 1 ? (
          <>
            <Field label="Full name" required value={valueOf("fullName", user.name)} onChange={(value) => setValue("fullName", value)} />
            <Field label="Mobile number" required value={valueOf("mobile")} onChange={(value) => setValue("mobile", value)} />
          </>
        ) : null}
        {kind === "campus" && step === 2 ? (
          <>
            <Field label="College" required value={valueOf("college", user.college)} onChange={(value) => setValue("college", value)} />
            <Field label="College ID" required value={valueOf("collegeId")} onChange={(value) => setValue("collegeId", value)} />
            <Field label="College email" required value={valueOf("collegeEmail", user.email)} onChange={(value) => setValue("collegeEmail", value)} />
          </>
        ) : null}
        {kind === "campus" && step === 3 ? (
          <Area label="Confirm you are a currently enrolled college student" required value={valueOf("whyAttend")} onChange={(value) => setValue("whyAttend", value)} />
        ) : null}

        {last ? (
          <>
            <div className="rounded-xl border border-border p-3 text-sm">
              <p>Name: {valueOf("fullName", user.name)}</p>
              <p>Email: {user.email}</p>
              <p>College: {valueOf("college", user.college)}</p>
              <p>Deadline: {guide.deadline}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={answers["terms"] === "yes"} onChange={(event) => setValue("terms", event.target.checked ? "yes" : "")} />
              I accept the event terms, privacy note and participation rules.
            </label>
          </>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {step > 1 ? (
            <Button type="button" variant="outline" className="rounded-full" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : null}
          <Button type="submit" className="rounded-full">
            {last ? "Submit registration" : "Continue"}
          </Button>
          <Button type="button" variant="ghost" className="rounded-full" onClick={() => pushPath(eventDetailHref(item, surface))}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  readOnly,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <label className="block text-sm">
      {label}
      <Input className="mt-1" value={value} required={required} readOnly={readOnly} onChange={(event) => onChange?.(event.target.value)} />
    </label>
  );
}

function Area({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block text-sm">
      {label}
      <Textarea className="mt-1" value={value} required={required} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
