import { ChipRow } from "@/components/common/ChipRow";
import { cn } from "@/lib/utils";

/** A row of choices where exactly one is on. */
export function ToggleChips<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <ChipRow>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={cn(
            "min-h-11 cursor-pointer rounded-full px-4 text-sm font-medium",
            option.value === value ? "bg-primary text-primary-foreground" : "bg-secondary text-navy hover:bg-accent",
          )}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      </ChipRow>
    </div>
  );
}
