import { AppLink } from "@/components/common/AppLink";
import { Reveal } from "@/components/motion/Reveal";
import { artForCompetition } from "@/components/platform/CompetitionCard";
import { finishFor } from "@/lib/finishes";
import type { CompetitionCard } from "@/lib/platform/types";
import { cn } from "@/lib/utils";

const steps: { name: string; kind: CompetitionCard["kind"]; href: string; height: string; delay: number; wide?: boolean }[] = [
  { name: "Quizzes", kind: "quiz", href: "/competitions?kind=quiz", height: "h-24", delay: 0.4, wide: true },
  { name: "Coding", kind: "coding", href: "/competitions?kind=coding", height: "h-28 sm:h-40", delay: 0.3 },
  { name: "All competitions", kind: "other", href: "/competitions", height: "h-44 sm:h-60", delay: 0.2 },
  { name: "Hackathons", kind: "hackathon", href: "/competitions?kind=hackathon", height: "h-20 sm:h-32", delay: 0.3 },
  { name: "Design", kind: "design", href: "/competitions?kind=design", height: "h-18", delay: 0.4, wide: true },
];

/** The winners' podium that opens the home page: one step for each kind of competition. */
export function Podium() {
  return (
    <ul className="mx-auto flex max-w-5xl items-end gap-2 sm:gap-3">
      {steps.map((step) => (
        <li key={step.kind} className={cn("min-w-0 flex-1", step.wide && "hidden sm:block")}>
          <Reveal delay={step.delay} className="card-hover relative">
            <img src={artForCompetition(step.kind)} alt="" width={600} height={600} className="relative -mb-[13%] aspect-square w-full object-contain" />
            <div className={cn("rounded-t-2xl bg-linear-to-b from-card/35 to-transparent px-1 pt-5 text-center lg:pt-7", finishFor(artForCompetition(step.kind), "strong"), step.height)}>
              <AppLink href={step.href} className="block text-xs leading-tight font-semibold text-navy after:absolute after:inset-0 min-[400px]:text-sm lg:text-base">
                {step.name}
              </AppLink>
            </div>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
