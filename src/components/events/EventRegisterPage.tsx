import { useMemo, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { EventArea, EventField } from "@/components/events/EventFields";
import { FormPage } from "@/components/common/FormPage";
import { ItemPlaceholder } from "@/components/common/Placeholders";
import { Field, selectClass } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import type { Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { listingDate } from "@/lib/catalog-index";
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
    return <ItemPlaceholder />;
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

  const setValue = (key: string, value: string) =>
    setAnswers((current) => ({ ...current, [key]: value }));
  const valueOf = (key: string, fallback = "") => answers[key] ?? fallback;

  if (!user) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Sign in to register"
          note="Registration is saved to your learner account."
          action={
            <Button asChild size="xl">
              <AppLink href={loginPath(eventDetailHref(item, "app") + "/register")}>
                Sign in
              </AppLink>
            </Button>
          }
        />
      </div>
    );
  }

  if (existing && !doneId) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Already registered"
          note={`Registration ID ${existing.id}. Status: ${existing.status}.`}
          action={
            <Button asChild size="xl">
              <AppLink href="/dashboard/registrations">Open my events</AppLink>
            </Button>
          }
        />
      </div>
    );
  }

  if (item.status === "ended" || (clockReady && deadlinePassed(guide.deadline, now))) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Registration closed"
          note="This event is no longer accepting registrations."
        />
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
      <div className="container-page py-8 lg:py-12">
        <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">
          Registration confirmed
        </h1>
        <p className="mt-3 max-w-[40rem] text-pretty text-muted-foreground">
          Your registration ID is {doneId}. A confirmation is saved in My Events. Email delivery
          starts when mail is connected.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild size="xl">
            <AppLink href="/dashboard/registrations">Open my events</AppLink>
          </Button>
          {kind === "hackathon" ? (
            <Button asChild variant="outline" size="xl">
              <AppLink href={eventTeamHref(item, "app")}>Set up team</AppLink>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="xl"
            onClick={() => {
              const blob = new Blob(
                [
                  `IQmath registration\nID: ${doneId}\nEvent: ${item.title}\nName: ${user.name}\nEmail: ${user.email}\n`,
                ],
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
    <FormPage
      title={`Register for ${item.title}`}
      intro={<p>Registration closes on {listingDate(guide.deadline)}.</p>}
      back={{ href: eventDetailHref(item, surface), label: item.title }}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (last) submit();
          else setStep(step + 1);
        }}
      >
        <div>
          <p className="text-sm text-muted-foreground">
            Step {step} of {steps.length}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-navy">{steps[step - 1]}</h2>
        </div>
        {kind === "workshop" && step === 1 ? (
          <>
            <EventField
              label="Full name"
              required={fieldRequired(rules["fullName"])}
              value={valueOf("fullName", user.name)}
              onChange={(value) => setValue("fullName", value)}
            />
            <EventField label="Email" value={user.email} readOnly />
            {fieldVisible(rules["mobile"]) ? (
              <EventField
                label="Mobile number"
                required={fieldRequired(rules["mobile"])}
                value={valueOf("mobile")}
                onChange={(value) => setValue("mobile", value)}
              />
            ) : null}
            {fieldVisible(rules["gender"]) ? (
              <EventField
                label="Gender"
                required={fieldRequired(rules["gender"])}
                value={valueOf("gender")}
                onChange={(value) => setValue("gender", value)}
              />
            ) : null}
          </>
        ) : null}
        {kind === "workshop" && step === 2 ? (
          <>
            <EventField
              label="College or organisation"
              required
              value={valueOf("college", user.college)}
              onChange={(value) => setValue("college", value)}
            />
            <EventField
              label="Department"
              value={valueOf("department")}
              onChange={(value) => setValue("department", value)}
            />
            <EventField
              label="Year or role"
              required
              value={valueOf("yearOrRole")}
              onChange={(value) => setValue("yearOrRole", value)}
            />
            <EventField
              label="Location"
              value={valueOf("location")}
              onChange={(value) => setValue("location", value)}
            />
          </>
        ) : null}
        {kind === "workshop" && step === 3 ? (
          <>
            <EventArea
              label="Why do you want to attend?"
              required
              value={valueOf("whyAttend")}
              onChange={(value) => setValue("whyAttend", value)}
            />
            <EventField
              label="Current skill level"
              required
              value={valueOf("skillLevel")}
              onChange={(value) => setValue("skillLevel", value)}
            />
            <EventArea
              label="Expectations"
              value={valueOf("expectations")}
              onChange={(value) => setValue("expectations", value)}
            />
          </>
        ) : null}
        {kind === "workshop" && step === 4 ? (
          <>
            {item.mode !== "online" ? (
              <EventField
                label="Dietary requirements"
                value={valueOf("diet")}
                onChange={(value) => setValue("diet", value)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                On-site questions stay hidden for this online workshop.
              </p>
            )}
            <EventField
              label="How did you hear about this workshop?"
              value={valueOf("heardFrom")}
              onChange={(value) => setValue("heardFrom", value)}
            />
          </>
        ) : null}

        {kind === "competition" && step === 1 ? (
          <>
            <EventField
              label="Full name"
              required
              value={valueOf("fullName", user.name)}
              onChange={(value) => setValue("fullName", value)}
            />
            <EventField label="Email" value={user.email} readOnly />
            <EventField
              label="Mobile number"
              required
              value={valueOf("mobile")}
              onChange={(value) => setValue("mobile", value)}
            />
          </>
        ) : null}
        {kind === "competition" && step === 2 ? (
          <>
            <EventField
              label="College"
              required
              value={valueOf("college", user.college)}
              onChange={(value) => setValue("college", value)}
            />
            <EventField
              label="Year or role"
              required
              value={valueOf("yearOrRole")}
              onChange={(value) => setValue("yearOrRole", value)}
            />
            <EventField
              label="Location"
              value={valueOf("location")}
              onChange={(value) => setValue("location", value)}
            />
          </>
        ) : null}
        {kind === "competition" && step === 3 ? (
          <EventArea
            label="Confirm you can sit both timed rounds on a laptop or phone"
            required
            value={valueOf("whyAttend")}
            onChange={(value) => setValue("whyAttend", value)}
          />
        ) : null}

        {kind === "hackathon" && step === 1 ? (
          <>
            <EventField
              label="Full name"
              required
              value={valueOf("fullName", user.name)}
              onChange={(value) => setValue("fullName", value)}
            />
            <EventField label="Email" value={user.email} readOnly />
            <EventField
              label="Mobile number"
              required
              value={valueOf("mobile")}
              onChange={(value) => setValue("mobile", value)}
            />
            <EventField
              label="College or organisation"
              required
              value={valueOf("college", user.college)}
              onChange={(value) => setValue("college", value)}
            />
            <EventField
              label="Year or role"
              required
              value={valueOf("yearOrRole")}
              onChange={(value) => setValue("yearOrRole", value)}
            />
          </>
        ) : null}
        {kind === "hackathon" && step === 2 ? (
          <Field label="Participation type">
            {(control) => (
              <select
                {...control}
                className={selectClass}
                value={valueOf(
                  "participation",
                  guide.participation === "individual" ? "individual" : "team",
                )}
                onChange={(event) => setValue("participation", event.target.value)}
              >
                {guide.participation !== "team" ? (
                  <option value="individual">Individual</option>
                ) : null}
                {guide.participation !== "individual" ? <option value="team">Team</option> : null}
              </select>
            )}
          </Field>
        ) : null}
        {kind === "hackathon" && step === 3 ? (
          valueOf("participation", "team") === "team" ? (
            <>
              <EventField
                label="Team name"
                required
                value={valueOf("teamName")}
                onChange={(value) => setValue("teamName", value)}
              />
              <p className="text-muted-foreground">
                Team size must stay between {guide.minTeam} and {guide.maxTeam}. Invite members
                after registration.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Individual entry does not need a team.</p>
          )
        ) : null}
        {kind === "hackathon" && step === 4 ? (
          <>
            <EventField
              label="Technical skills"
              value={valueOf("skills")}
              onChange={(value) => setValue("skills", value)}
            />
            <EventField
              label="GitHub"
              value={valueOf("github")}
              onChange={(value) => setValue("github", value)}
            />
          </>
        ) : null}

        {kind === "campus" && step === 1 ? (
          <>
            <EventField
              label="Full name"
              required
              value={valueOf("fullName", user.name)}
              onChange={(value) => setValue("fullName", value)}
            />
            <EventField
              label="Mobile number"
              required
              value={valueOf("mobile")}
              onChange={(value) => setValue("mobile", value)}
            />
          </>
        ) : null}
        {kind === "campus" && step === 2 ? (
          <>
            <EventField
              label="College"
              required
              value={valueOf("college", user.college)}
              onChange={(value) => setValue("college", value)}
            />
            <EventField
              label="College ID"
              required
              value={valueOf("collegeId")}
              onChange={(value) => setValue("collegeId", value)}
            />
            <EventField
              label="College email"
              required
              value={valueOf("collegeEmail", user.email)}
              onChange={(value) => setValue("collegeEmail", value)}
            />
          </>
        ) : null}
        {kind === "campus" && step === 3 ? (
          <EventArea
            label="Confirm you are a currently enrolled college student"
            required
            value={valueOf("whyAttend")}
            onChange={(value) => setValue("whyAttend", value)}
          />
        ) : null}

        {last ? (
          <>
            <dl className="space-y-2">
              {[
                ["Name", valueOf("fullName", user.name)],
                ["Email", user.email],
                ["College", valueOf("college", user.college)],
                ["Deadline", listingDate(guide.deadline)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 text-right font-medium wrap-anywhere text-navy">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-primary"
                checked={answers["terms"] === "yes"}
                onChange={(event) => setValue("terms", event.target.checked ? "yes" : "")}
              />
              I accept the event terms, privacy note and participation rules.
            </label>
          </>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          {step > 1 ? (
            <Button type="button" variant="outline" size="xl" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : null}
          <Button type="submit" size="xl">
            {last ? "Submit registration" : "Continue"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xl"
            onClick={() => pushPath(eventDetailHref(item, surface))}
          >
            Cancel
          </Button>
        </div>
      </form>
    </FormPage>
  );
}
