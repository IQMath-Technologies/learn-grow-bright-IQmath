import { z } from "zod";

import { Field, selectClass } from "@/components/platform/Field";
import { Input } from "@/components/ui/input";
import type { FieldErrors, ProfileInput, ProfileView } from "@/lib/platform/types";

/** What the form holds while someone is typing, when answers may still be missing. */
export const profileDraftShape = z.object({
  name: z.string(),
  occupation: z.enum(["", "student", "professional"]),
  institution: z.string(),
  course: z.string(),
  graduationYear: z.string(),
  dateOfBirth: z.string(),
});

export type ProfileDraft = z.infer<typeof profileDraftShape>;

export function toProfileDraft(profile: ProfileView): ProfileDraft {
  return {
    name: profile.name,
    occupation: profile.occupation ?? "",
    institution: profile.institution,
    course: profile.course,
    graduationYear: profile.graduationYear === null ? "" : String(profile.graduationYear),
    dateOfBirth: profile.dateOfBirth,
  };
}

/** The answers in the shape the server takes, or the one problem the server could not name well. */
export function readProfileDraft(draft: ProfileDraft): ProfileInput | null {
  if (!draft.occupation) return null;
  const { occupation, graduationYear, ...rest } = draft;
  return { ...rest, occupation, graduationYear: graduationYear.trim() ? Number(graduationYear) : null };
}

export const missingOccupation: FieldErrors = { occupation: "Choose student or working professional." };

export function ProfileFields({
  draft,
  errors,
  onChange,
}: {
  draft: ProfileDraft;
  errors: FieldErrors;
  onChange: (draft: ProfileDraft) => void;
}) {
  const student = draft.occupation === "student";
  const set = (patch: Partial<ProfileDraft>) => onChange({ ...draft, ...patch });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" hint="As it should appear on results." error={errors["name"]} className="sm:col-span-2">
        {(control) => (
          <Input {...control} autoComplete="name" maxLength={191} value={draft.name} onChange={(event) => set({ name: event.target.value })} />
        )}
      </Field>
      <Field label="Date of birth" error={errors["dateOfBirth"]}>
        {(control) => (
          <Input {...control} type="date" autoComplete="bday" value={draft.dateOfBirth} onChange={(event) => set({ dateOfBirth: event.target.value })} />
        )}
      </Field>
      <Field label="You are a" error={errors["occupation"]}>
        {(control) => (
          <select
            {...control}
            className={selectClass}
            value={draft.occupation}
            onChange={(event) => {
              const value = event.target.value;
              set({ occupation: value === "student" || value === "professional" ? value : "" });
            }}
          >
            <option value="">Choose one</option>
            <option value="student">Student</option>
            <option value="professional">Working professional</option>
          </select>
        )}
      </Field>
      <Field label={student ? "College or university" : "College or employer"} error={errors["institution"]} className="sm:col-span-2">
        {(control) => (
          <Input {...control} maxLength={255} value={draft.institution} onChange={(event) => set({ institution: event.target.value })} />
        )}
      </Field>
      <Field label="Course" optional={!student} hint="Such as B.Tech Computing." error={errors["course"]}>
        {(control) => <Input {...control} maxLength={255} value={draft.course} onChange={(event) => set({ course: event.target.value })} />}
      </Field>
      <Field label="Graduation year" optional={!student} hint="The year you finish or finished." error={errors["graduationYear"]}>
        {(control) => (
          <Input
            {...control}
            type="number"
            inputMode="numeric"
            min={1950}
            max={2100}
            value={draft.graduationYear}
            onChange={(event) => set({ graduationYear: event.target.value })}
          />
        )}
      </Field>
    </div>
  );
}
