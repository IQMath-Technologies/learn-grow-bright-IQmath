import type { ReactNode } from "react";

/** One group of questions in a longer form. */
export function FormGroup({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-navy">{title}</h2>
      {note ? <p className="mt-1 text-sm text-pretty text-muted-foreground">{note}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
