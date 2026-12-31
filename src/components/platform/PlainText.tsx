import { cn } from "@/lib/utils";

const link = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/g;

/** Text an organiser typed: keeps its line breaks, turns web addresses into links and runs no markup. */
export function PlainText({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn("text-pretty whitespace-pre-line", className)}>
      {text.split(link).map((part, index) =>
        index % 2 === 1 ? (
          <a key={`${index}-${part}`} href={part} className="break-all text-navy underline underline-offset-4" target="_blank" rel="noopener noreferrer nofollow">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}
