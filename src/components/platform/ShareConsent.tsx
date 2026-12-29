import type { ReactNode } from "react";

/** Says exactly what the organiser will see. Not ticked beforehand, because consent must be given. */
export function ShareConsent({
  organisation,
  agreed,
  error,
  onChange,
}: {
  organisation: string;
  agreed: boolean;
  error: string | undefined;
  onChange: (agreed: boolean) => void;
}): ReactNode {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0"
          checked={agreed}
          aria-invalid={Boolean(error)}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>
          Share my name, email, college or employer, course and graduation year with <strong>{organisation}</strong> to run this competition. My date of
          birth is only used to check my age and is not shared. If I win, my team name, or my own name without one, appears on the public page.
        </span>
      </label>
      {error ? <p className="mt-1 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
