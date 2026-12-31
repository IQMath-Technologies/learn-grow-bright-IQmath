import { createFileRoute } from "@tanstack/react-router";

import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { QuestionTestForm } from "@/components/admin/QuestionTestForm";
import { requireAdminRoute } from "@/lib/admin-guard";

export const Route = createFileRoute("/admin/question-bank/tests/new")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/tests/new"),
  head: () => ({ meta: [{ title: "New question bank test | IQmath Technologies" }] }),
  component: () => (
    <QuestionBankShell title="New test">
      <QuestionTestForm />
    </QuestionBankShell>
  ),
});
