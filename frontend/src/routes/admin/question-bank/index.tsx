import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { AppLink } from "@/components/common/AppLink";
import { requireAdminRoute } from "@/lib/admin-guard";
import { getQuestionBankCountsFn } from "@/lib/qb.functions";
import type { QbDashboardCounts } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank"),
  head: () => ({ meta: [{ title: "Question bank | IQmath Technologies" }] }),
  component: QuestionBankHome,
});

function QuestionBankHome() {
  const [counts, setCounts] = useState<QbDashboardCounts | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void getQuestionBankCountsFn()
      .then(setCounts)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load the question bank.");
      });
  }, []);

  return (
    <QuestionBankShell title="Question bank">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <dl className="grid gap-4 sm:grid-cols-4">
        <Stat label="Modules" value={counts?.modules ?? 0} />
        <Stat label="Questions" value={counts?.questions ?? 0} />
        <Stat label="Tests" value={counts?.tests ?? 0} />
        <Stat label="Attempts" value={counts?.attempts ?? 0} />
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <AppLink href="/admin/question-bank/modules" className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">
          Manage modules
        </AppLink>
        <AppLink href="/admin/question-bank/tests" className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent">
          Build a test
        </AppLink>
      </div>
    </QuestionBankShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 lg:p-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-navy">{value}</dd>
    </div>
  );
}
