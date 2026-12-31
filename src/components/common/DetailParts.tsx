import type { ReactNode } from "react";

/** Short facts as label and value, two to a row when there is room. */
export function FactGrid({
  facts,
}: {
  facts: readonly (readonly [label: string, value: ReactNode])[];
}) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm">{label}</dt>
          <dd className="mt-0.5 wrap-anywhere text-navy">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Parts that follow each other in time, such as an agenda or the rounds of an event. */
export function StepList({
  steps,
}: {
  steps: readonly { id: string; when: string; title: string; detail?: ReactNode }[];
}) {
  return (
    <ol className="divide-y divide-border border-y border-border">
      {steps.map((step) => (
        <li key={step.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <p className="text-sm sm:pt-0.5">{step.when}</p>
          <div className="min-w-0">
            <h3 className="font-semibold text-navy">{step.title}</h3>
            {step.detail ? <div className="mt-1">{step.detail}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A person beside their picture. */
export function PersonRow({
  image,
  name,
  role,
  children,
}: {
  image: string;
  name: string;
  role?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-4">
      <img src={image} alt="" className="size-16 shrink-0 rounded-full object-cover lg:size-20" />
      <div className="min-w-0">
        <p className="text-lg font-semibold text-navy">{name}</p>
        {role ? <p className="text-sm">{role}</p> : null}
        {children ? <div className="mt-2 wrap-anywhere">{children}</div> : null}
      </div>
    </div>
  );
}

/** The topics of an item, as small labels. */
export function TagList({ tags }: { tags: readonly string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Topics" className="mt-4 flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-navy">
          {tag}
        </li>
      ))}
    </ul>
  );
}

export const textLink =
  "inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4";
