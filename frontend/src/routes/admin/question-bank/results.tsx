import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdminRoute } from "@/lib/admin-guard";
import { downloadBase64File, XLSX_MIME } from "@/lib/qb-client";
import { exportQbAdminResultsFn, listQbAdminResultsFn, listQbSectionsFn, listQbTestsFn } from "@/lib/qb.functions";
import type { QbAttemptSummary, QbSectionRecord, QbTestRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/results")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/results"),
  head: () => ({ meta: [{ title: "Question bank results | IQmath Technologies" }] }),
  component: ResultsPage,
});

function ResultsPage() {
  const [sections, setSections] = useState<QbSectionRecord[]>([]);
  const [tests, setTests] = useState<QbTestRecord[]>([]);
  const [rows, setRows] = useState<QbAttemptSummary[]>([]);
  const [sectionId, setSectionId] = useState("");
  const [testId, setTestId] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    void Promise.all([listQbSectionsFn(), listQbTestsFn()]).then(([nextSections, nextTests]) => {
      setSections(nextSections);
      setTests(nextTests);
    });
  }, []);

  useEffect(() => {
    void listQbAdminResultsFn({
      data: {
        sectionId: sectionId || undefined,
        testId: testId || undefined,
        query: query || undefined,
      },
    })
      .then(setRows)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load results."));
  }, [sectionId, testId, query]);

  return (
    <QuestionBankShell title="Results">
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminField label="Section">
          <select
            className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
            value={sectionId}
            onChange={(event) => setSectionId(event.target.value)}
          >
            <option value="">All sections</option>
            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Test">
          <select
            className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
            value={testId}
            onChange={(event) => setTestId(event.target.value)}
          >
            <option value="">All tests</option>
            {tests.map((test) => (
              <option key={test.id} value={test.id}>
                {test.name}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Search">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Candidate or test" />
        </AdminField>
      </div>
      <Button
        type="button"
        className="mt-3"
        variant="outline"
        onClick={() => {
          void exportQbAdminResultsFn({
            data: {
              sectionId: sectionId || undefined,
              testId: testId || undefined,
              query: query || undefined,
            },
          })
            .then((file) => downloadBase64File(file.fileName, file.base64, XLSX_MIME))
            .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not export results."));
        }}
      >
        Export Excel
      </Button>
      <div className="mt-4 overflow-auto rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2">Candidate</th>
              <th className="px-3 py-2">Test</th>
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2">
                  {row.candidateName}
                  <span className="block text-muted-foreground">{row.candidateEmail}</span>
                </td>
                <td className="px-3 py-2">
                  {row.testName}
                  <span className="block text-muted-foreground">{row.sectionName}</span>
                </td>
                <td className="px-3 py-2">
                  {row.status === "submitted" ? `${row.score ?? 0}/${row.total}, ${row.percentage ?? 0}%` : "In progress"}
                </td>
                <td className="px-3 py-2">{row.passed == null ? "—" : row.passed ? "Pass" : "Fail"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </QuestionBankShell>
  );
}
