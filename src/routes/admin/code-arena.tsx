import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { AdminShell } from "@/components/admin/AdminShell";
import { demoLearners } from "@/lib/demo-learners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useAdminSession } from "@/lib/admin-session";
import { notifyUsers } from "@/lib/activity";
import { readLms, writeLms, type ArenaProblem, type ArenaTest } from "@/lib/lms-store";

export const Route = createFileRoute("/admin/code-arena")({
  beforeLoad: () => requireAdminRoute("/admin/code-arena"),
  head: () => ({ meta: [{ title: "Code Arena | IQmath Technologies" }] }),
  component: CodeArenaAdminPage,
});

function emptyProblem(): ArenaProblem {
  return {
    id: crypto.randomUUID(),
    title: "",
    description: "",
    difficulty: "Easy",
    testCases: [{ input: "", output: "" }],
  };
}

function CodeArenaAdminPage() {
  const { admin } = useAdminSession();
  const { listUsers } = demoLearners;
  const [lms, setLms] = useState(readLms);
  const [title, setTitle] = useState("");
  const [passKey, setPassKey] = useState("");
  const [timeLimit, setTimeLimit] = useState("60");
  const [problems, setProblems] = useState<ArenaProblem[]>([emptyProblem()]);

  const refresh = () => setLms(readLms());

  const download = (test: ArenaTest) => {
    const rows = [
      "Student Name,Problems Solved,Time Taken",
      ...lms.arenaResults
        .filter((entry) => entry.testId === test.id)
        .map((entry) => `${entry.studentName},${entry.problemsSolved},${entry.timeTaken}`),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${test.title.replaceAll(" ", "-")}-results.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Code Arena">
      <form
        className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !passKey.trim() || problems.some((entry) => !entry.title.trim())) {
            toast.error("Title, pass key, and at least one problem are required.");
            return;
          }
          const next = readLms();
          const test: ArenaTest = {
            id: crypto.randomUUID(),
            title: title.trim(),
            passKey: passKey.trim(),
            timeLimit: Number(timeLimit) || 60,
            instructorId: admin?.id ?? "",
            createdAt: new Date().toISOString(),
            problems: problems.map((entry) => ({ ...entry, title: entry.title.trim() })),
          };
          writeLms({ ...next, arenas: [test, ...next.arenas] });
          notifyUsers(
            listUsers().filter((user) => user.role === "student").map((user) => user.id),
            `Challenge '${test.title}' is live.`,
          );
          refresh();
          setTitle("");
          setPassKey("");
          setProblems([emptyProblem()]);
          toast.success("Challenge published.");
        }}
      >
        <AdminField label="Challenge title">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </AdminField>
        <AdminField label="Pass key">
          <Input value={passKey} onChange={(event) => setPassKey(event.target.value)} required />
        </AdminField>
        <AdminField label="Time limit">
          <Input
            type="number"
            min="1"
            value={timeLimit}
            onChange={(event) => setTimeLimit(event.target.value)}
            placeholder="Minutes"
          />
        </AdminField>
        {problems.map((problem, index) => (
          <div key={problem.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Problem title">
              <Input
                value={problem.title}
                onChange={(event) =>
                  setProblems((current) =>
                    current.map((entry, entryIndex) =>
                      entryIndex === index ? { ...entry, title: event.target.value } : entry,
                    ),
                  )
                }
              />
            </AdminField>
            <AdminField label="Description">
              <Textarea
                value={problem.description}
                onChange={(event) =>
                  setProblems((current) =>
                    current.map((entry, entryIndex) =>
                      entryIndex === index ? { ...entry, description: event.target.value } : entry,
                    ),
                  )
                }
              />
            </AdminField>
            <AdminField label="Test cases">
              <Textarea
                value={problem.testCases
                  .map((entry) => `${entry.hidden ? "hidden|" : ""}${entry.input}|${entry.output}`)
                  .join("\n")}
                onChange={(event) => {
                  const testCases = event.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .flatMap((line) => {
                      const hidden = line.startsWith("hidden|");
                      const body = hidden ? line.slice(7) : line;
                      const [input, ...rest] = body.split("|");
                      const output = rest.join("|").trim();
                      return input?.trim() && output ? [{ input: input.trim(), output, hidden }] : [];
                    });
                  setProblems((current) =>
                    current.map((entry, entryIndex) => (entryIndex === index ? { ...entry, testCases } : entry)),
                  );
                }}
                placeholder="input|output or hidden|input|output"
              />
            </AdminField>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setProblems((current) => [...current, emptyProblem()])}>
            Add problem
          </Button>
          <Button type="submit">Create challenge</Button>
        </div>
      </form>

      <ul className="mt-4 space-y-3">
        {lms.arenas.map((test) => (
          <li key={test.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <p className="font-semibold text-navy">{test.title}</p>
            <p className="text-sm text-muted-foreground">
              {test.problems.length} problems, {test.timeLimit} minutes
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {lms.arenaResults
                .filter((entry) => entry.testId === test.id)
                .map((entry) => (
                  <li key={entry.id}>
                    {entry.studentName}, {entry.email}, score {entry.score}, {entry.problemsSolved} solved,{" "}
                    {entry.timeTaken}
                  </li>
                ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => download(test)}>
                Download CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const next = readLms();
                  writeLms({
                    ...next,
                    arenas: next.arenas.filter((entry) => entry.id !== test.id),
                    arenaResults: next.arenaResults.filter((entry) => entry.testId !== test.id),
                  });
                  refresh();
                  toast.success("Challenge deleted.");
                }}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
