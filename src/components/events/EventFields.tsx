import { Field as LabelledField } from "@/components/platform/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** A one-line answer on an event registration form. */
export function EventField({
  label,
  value,
  onChange,
  required = false,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <LabelledField label={label} optional={!required && !readOnly}>
      {(control) => (
        <Input
          {...control}
          value={value}
          required={required}
          readOnly={readOnly}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
    </LabelledField>
  );
}

/** A longer answer on an event registration form. */
export function EventArea({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <LabelledField label={label} optional={!required}>
      {(control) => (
        <Textarea
          {...control}
          value={value}
          required={required}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </LabelledField>
  );
}
