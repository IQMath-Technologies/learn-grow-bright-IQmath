import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CodeEditor } from "@/components/coding/CodeEditor";
import { BackLink } from "@/components/common/BackLink";
import { Button } from "@/components/ui/button";
import { runCode } from "@/lib/code-runner";
import { monacoLanguage, starterFor } from "@/lib/code-templates";
import { CertificateClaim } from "@/components/learn/CertificateClaim";
import { publicTestCases, readLms, writeLms, type CodingChallenge, type CodingLanguage } from "@/lib/lms-store";
import { useSession } from "@/lib/session";

const stages = ["Easy", "Medium", "Hard"] as const;

export function CodingCoursePlayer({
  courseId,
  slug,
  title,
  language,
}: {
  courseId: string;
  slug: string;
  title: string;
  language: CodingLanguage;
}) {
  const { user } = useSession();
  const [lms, setLms] = useState(readLms);
  const challenges = lms.challenges.filter((entry) => entry.courseId === courseId);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = challenges.find((entry) => entry.id === activeId) ?? null;

  const solvedIds = useMemo(() => {
    if (!user) return [];
    return lms.solves.filter((entry) => entry.userId === user.id).map((entry) => entry.challengeId);
  }, [lms.solves, user]);

  const stageOpen = (stage: (typeof stages)[number]) => {
    if (stage === "Easy") return true;
    const previous = stage === "Medium" ? "Easy" : "Medium";
    const required = challenges.filter((entry) => entry.difficulty === previous);
    return required.length > 0 && required.every((entry) => solvedIds.includes(entry.id));
  };

  if (active) {
    return (
      <ChallengeScreen
        challenge={active}
        language={language}
        solved={solvedIds.includes(active.id)}
        onBack={() => setActiveId(null)}
        onSolved={(code) => {
          if (!user) return;
          const next = readLms();
          if (!next.solves.some((entry) => entry.userId === user.id && entry.challengeId === active.id)) {
            next.solves.push({
              userId: user.id,
              challengeId: active.id,
              code,
              solvedAt: new Date().toISOString(),
            });
            writeLms(next);
          }
          setLms(readLms());
          toast.success("Problem solved");
        }}
      />
    );
  }

  return (
    <div className="container-page pt-2 pb-12 lg:pt-4">
      <BackLink href={`/dashboard/catalog/learn/courses/${slug}`} label="Course" />
      <h1 className="mt-2 text-3xl font-semibold text-balance text-navy lg:text-4xl">{title}</h1>
      <p className="mt-3 text-muted-foreground">Language locked to {language}.</p>
      <div className="mt-6">
        <CertificateClaim
          courseId={courseId}
          title={title}
          eligible={challenges.length > 0 && challenges.every((entry) => solvedIds.includes(entry.id))}
        />
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-3 lg:gap-5">
        {stages.map((stage) => {
          const open = stageOpen(stage);
          const items = challenges.filter((entry) => entry.difficulty === stage);
          return (
            <section key={stage} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
              <h2 className="text-lg font-semibold text-navy">{stage}</h2>
              {!open ? <p className="mt-2 text-sm text-muted-foreground">Locked until the previous stage is complete.</p> : null}
              {open && items.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No problems in this stage yet.</p>
              ) : null}
              <ul className="-mx-3 mt-3 space-y-1">
                {items.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      disabled={!open}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left hover:bg-accent disabled:opacity-50"
                      onClick={() => setActiveId(entry.id)}
                    >
                      <span>{entry.title}</span>
                      <span className="text-sm text-muted-foreground">{solvedIds.includes(entry.id) ? "Solved" : "Open"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ChallengeScreen({
  challenge,
  language,
  solved,
  onBack,
  onSolved,
}: {
  challenge: CodingChallenge;
  language: CodingLanguage;
  solved: boolean;
  onBack: () => void;
  onSolved: (code: string) => void;
}) {
  const [code, setCode] = useState(starterFor(language));
  const [output, setOutput] = useState("");
  const [runPassed, setRunPassed] = useState(false);
  const [pending, setPending] = useState(false);
  const visible = publicTestCases(challenge.testCases);

  const execute = (submit: boolean) => {
    setPending(true);
    const cases = submit ? challenge.testCases : visible;
    void runCode(language, code, cases).then(
      (report) => {
        setPending(false);
        const passed = report.stats.passed === report.stats.total && report.stats.total > 0;
        setOutput(`${passed ? "Accepted" : "Wrong Answer"}\n${report.results.map((entry) => `${entry.status}: ${entry.actual}`).join("\n")}`);
        if (!submit) setRunPassed(passed);
        if (submit && passed) onSolved(code);
      },
      (error: unknown) => {
        setPending(false);
        setRunPassed(false);
        setOutput(error instanceof Error ? error.message : "Runtime error");
      },
    );
  };

  return (
    <div className="container-page grid gap-8 pt-2 pb-12 lg:grid-cols-2 lg:gap-12 lg:pt-4">
      <div>
        <button
          type="button"
          className="-ml-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-navy"
          onClick={onBack}
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          All problems
        </button>
        <h1 className="mt-2 text-3xl font-semibold text-balance text-navy">{challenge.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground first-letter:uppercase">{language}</p>
        <p className="mt-4 text-pretty text-muted-foreground">{challenge.description}</p>
        <ul className="mt-6 space-y-3">
          {visible.map((entry, index) => (
            <li key={`${entry.input}-${index}`} className="rounded-md bg-secondary p-4 font-mono text-sm wrap-anywhere">
              <p>Input: {entry.input}</p>
              <p className="mt-1">Output: {entry.output}</p>
            </li>
          ))}
        </ul>
        {solved ? <p className="mt-4 font-semibold text-navy">Solved</p> : null}
      </div>
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground lg:pt-3">Use return, do not use input().</p>
        <CodeEditor
          language={monacoLanguage(language)}
          value={code}
          onChange={(next) => {
            setCode(next);
            setRunPassed(false);
          }}
        />
        <pre className="min-h-20 overflow-x-auto rounded-md bg-navy p-4 text-xs text-navy-foreground">{output || "Output"}</pre>
        <div className="flex gap-2">
          <Button type="button" size="xl" variant="outline" disabled={pending} onClick={() => execute(false)}>
            Run code
          </Button>
          <Button type="button" size="xl" disabled={pending || !runPassed} onClick={() => execute(true)}>
            Submit
          </Button>
        </div>
      </div>
    </div>
  );
}
