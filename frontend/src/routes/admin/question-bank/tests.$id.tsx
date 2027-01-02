import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { QuestionTestForm } from "@/components/admin/QuestionTestForm";
import { requireAdminRoute } from "@/lib/admin-guard";
import { getQbTestFn } from "@/lib/qb.functions";
import type { QbTestRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/tests/$id")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/tests"),
  head: () => ({ meta: [{ title: "Edit question bank test | IQmath Technologies" }] }),
  component: EditTestPage,
});

function EditTestPage() {
  const { id } = Route.useParams();
  const [test, setTest] = useState<QbTestRecord | null>(null);

  useEffect(() => {
    void getQbTestFn({ data: { id } })
      .then(setTest)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load the test."));
  }, [id]);

  return (
    <QuestionBankShell title={test?.name ?? "Edit test"}>
      {test ? <QuestionTestForm test={test} /> : <LinesPlaceholder />}
    </QuestionBankShell>
  );
}
