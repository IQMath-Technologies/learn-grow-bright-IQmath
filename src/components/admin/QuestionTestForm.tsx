import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePushPath } from "@/lib/nav";
import { listQbModulesFn, listQbSectionsFn, saveQbTestFn } from "@/lib/qb.functions";
import type { QbModuleRecord, QbSectionRecord, QbTestRecord } from "@/lib/qb-types";

export function QuestionTestForm({ test }: { test?: QbTestRecord }) {
  const pushPath = usePushPath();
  const [sections, setSections] = useState<QbSectionRecord[]>([]);
  const [modules, setModules] = useState<QbModuleRecord[]>([]);
  const [name, setName] = useState(test?.name ?? "");
  const [sectionId, setSectionId] = useState(test?.sectionId ?? "");
  const [durationMinutes, setDurationMinutes] = useState(test?.durationMinutes ?? 15);
  const [passPercent, setPassPercent] = useState(test?.passPercent ?? 60);
  const [shuffleOptions, setShuffleOptions] = useState(test?.shuffleOptions ?? true);
  const [showAnswers, setShowAnswers] = useState(test?.showAnswers ?? true);
  const [status, setStatus] = useState(test?.status ?? "draft");
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries((test?.modules ?? []).map((entry) => [entry.moduleId, entry.questionCount])),
  );

  useEffect(() => {
    void Promise.all([listQbSectionsFn(), listQbModulesFn()]).then(([nextSections, nextModules]) => {
      setSections(nextSections);
      setModules(nextModules.filter((module) => !module.archived));
      if (!sectionId && nextSections[0]) setSectionId(nextSections[0].id);
    });
  }, [sectionId]);

  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-5 lg:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        const selected = Object.entries(counts)
          .filter(([, count]) => count > 0)
          .map(([moduleId, questionCount]) => ({ moduleId, questionCount }));
        void saveQbTestFn({
          data: {
            id: test?.id,
            sectionId,
            name,
            durationMinutes,
            passPercent,
            shuffleOptions,
            showAnswers,
            status,
            modules: selected,
          },
        })
          .then(() => {
            toast.success("Test saved.");
            pushPath("/admin/question-bank/tests");
          })
          .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not save the test."));
      }}
    >
      <AdminField label="Test name">
        <Input value={name} onChange={(event) => setName(event.target.value)} required />
      </AdminField>
      <AdminField label="Section">
        <select
          className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
          value={sectionId}
          onChange={(event) => setSectionId(event.target.value)}
          required
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.name}
            </option>
          ))}
        </select>
      </AdminField>
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Duration in minutes">
          <Input
            type="number"
            value={durationMinutes}
            onChange={(event) => setDurationMinutes(Number(event.target.value))}
          />
        </AdminField>
        <AdminField label="Pass percentage">
          <Input
            type="number"
            value={passPercent}
            onChange={(event) => setPassPercent(Number(event.target.value))}
          />
        </AdminField>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={shuffleOptions} onChange={(event) => setShuffleOptions(event.target.checked)} />
        Shuffle options
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} />
        Show answers after submit
      </label>
      <AdminField label="Status">
        <select
          className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
          value={status}
          onChange={(event) => setStatus(event.target.value === "published" ? "published" : "draft")}
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </AdminField>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy">Questions from each module</p>
        {modules.map((module) => (
          <label key={module.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              {module.name}, {module.activeQuestionCount} active
            </span>
            <Input
              className="w-24"
              type="number"
              min={0}
              value={counts[module.id] ?? 0}
              onChange={(event) => setCounts({ ...counts, [module.id]: Number(event.target.value) })}
            />
          </label>
        ))}
      </div>
      <Button type="submit" className="lg:justify-self-start">Save test</Button>
    </form>
  );
}
