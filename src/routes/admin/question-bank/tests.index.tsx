import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { AppLink } from "@/components/common/AppLink";
import { requireAdminRoute } from "@/lib/admin-guard";
import { listQbTestsFn } from "@/lib/qb.functions";
import type { QbTestRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/tests/")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/tests"),
  head: () => ({ meta: [{ title: "Question bank tests | IQmath Technologies" }] }),
  component: TestsPage,
});

function TestsPage() {
  const [tests, setTests] = useState<QbTestRecord[]>([]);

  useEffect(() => {
    void listQbTestsFn()
      .then(setTests)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load tests."));
  }, []);

  return (
    <QuestionBankShell title="Tests">
      <AppLink
        href="/admin/question-bank/tests/new"
        className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        New test
      </AppLink>
      <ul className="mt-4 space-y-3">
        {tests.map((test) => (
          <li key={test.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{test.name}</p>
                <p className="text-sm text-muted-foreground">
                  {test.sectionName}, {test.status}, {test.durationMinutes} min, pass {test.passPercent}%
                </p>
              </div>
              <AppLink
                href={`/admin/question-bank/tests/${test.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
              >
                Edit
              </AppLink>
            </div>
          </li>
        ))}
      </ul>
    </QuestionBankShell>
  );
}
