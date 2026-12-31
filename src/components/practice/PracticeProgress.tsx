import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Button } from "@/components/ui/button";
import type { TestResult } from "@/lib/activity";
import type { HiringSkill } from "@/lib/hiring-data";
import { scorePercent } from "@/lib/hiring-progress";
import { cn } from "@/lib/utils";

function attemptedParts(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: value, time: "" };
  return {
    day: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    time: date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
  };
}

export function PracticeProgress({
  testResults,
  interviewResults,
  skills,
  learnHref,
  only,
}: {
  testResults: TestResult[];
  interviewResults: TestResult[];
  skills: HiringSkill[];
  learnHref: (href: string) => string;
  /** Set when the page has only this kind of attempt, so there is nothing to switch between. */
  only?: "tests" | "interviews";
}) {
  const [tab, setTab] = useState<"tests" | "interviews">(only ?? "tests");
  const [difficulty, setDifficulty] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = tab === "tests" ? testResults : interviewResults;
  const filtered = useMemo(
    () =>
      rows
        .filter((row) => difficulty === "all" || (row.difficulty ?? "Beginner") === difficulty)
        .toSorted((left, right) => Date.parse(right.at) - Date.parse(left.at)),
    [difficulty, rows],
  );
  const open = filtered.find((row) => row.id === openId) ?? rows.find((row) => row.id === openId);

  return (
    <section>
      <h2 className="text-2xl font-semibold text-navy">My progress</h2>
      <div className="mt-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {only ? null : (
            <ToggleChips
              label="Kind of attempt"
              options={[
                { value: "tests", label: "Mock Tests" },
                { value: "interviews", label: "Mock Interviews" },
              ]}
              value={tab}
              onChange={setTab}
            />
          )}
          {rows.length === 0 ? null : (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Difficulty
              <select
                className="h-11 rounded-md border border-input bg-card px-3 text-base text-navy lg:h-9 lg:text-sm"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
              >
                <option value="all">All</option>
                <option value="Beginner">Beginner</option>
                <option value="Basic">Basic</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </label>
          )}
        </div>
        {filtered.length === 0 ? (
          <p className={cn("text-sm text-muted-foreground", rows.length === 0 && only ? "" : "mt-4")}>
            {rows.length > 0
              ? "No attempts at this difficulty. Choose All to see the rest."
              : tab === "tests"
                ? "No attempts yet. Your score appears here when you finish a test."
                : "No attempts yet. Your report appears here when you finish an interview."}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Attempted</th>
                  <th className="px-3 py-2 font-medium">Difficulty</th>
                  <th className="px-3 py-2 text-right font-medium">Score</th>
                  <th className="py-2 pl-3">
                    <span className="sr-only">Report</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const attempted = attemptedParts(row.at);
                  return (
                    <tr key={row.id} className="border-t border-border">
                      <td className="py-3 pr-3 text-navy">
                        <span className="block">{attempted.day}</span>
                        <span className="block text-muted-foreground">{attempted.time}</span>
                      </td>
                      <td className="px-3 py-3 text-navy">{row.difficulty ?? "Beginner"}</td>
                      <td className="px-3 py-3 text-right text-navy tabular-nums">{scorePercent(row)}%</td>
                      <td className="py-3 pl-3 text-right">
                        <Button type="button" variant="outline" onClick={() => setOpenId(row.id)}>
                          View report
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {open ? (
          <div className="mt-4 rounded-md bg-primary-soft p-4">
            <p className="font-semibold text-navy">{open.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Sample report: {open.score} of {open.total} correct ({scorePercent(open)}%), {attemptedParts(open.at).day}{" "}
              {attemptedParts(open.at).time}
            </p>
            <Button type="button" variant="outline" className="mt-3" onClick={() => setOpenId(null)}>
              Close report
            </Button>
          </div>
        ) : null}
      </div>
      {skills.length > 0 ? (
        <>
          <h3 className="mt-8 text-lg font-semibold text-navy">Skills to improve</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {skills.map((skill) => (
              <li key={skill.title}>
                <AppLink
                  href={learnHref(skill.href)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-navy hover:bg-accent"
                >
                  {skill.title}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </AppLink>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
