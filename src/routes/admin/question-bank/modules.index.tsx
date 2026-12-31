import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { requireAdminRoute } from "@/lib/admin-guard";
import { listQbModulesFn, removeQbModuleFn, saveQbModuleFn } from "@/lib/qb.functions";
import type { QbModuleRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/modules/")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/modules"),
  head: () => ({ meta: [{ title: "Question modules | IQmath Technologies" }] }),
  component: QuestionModulesPage,
});

function QuestionModulesPage() {
  const [modules, setModules] = useState<QbModuleRecord[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const reload = () => {
    void listQbModulesFn()
      .then(setModules)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load modules."));
  };

  useEffect(() => {
    reload();
  }, []);

  return (
    <QuestionBankShell title="Modules">
      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void saveQbModuleFn({ data: { id: editingId ?? undefined, name, description } })
            .then(() => {
              toast.success(editingId ? "Module updated." : "Module created.");
              setName("");
              setDescription("");
              setEditingId(null);
              reload();
            })
            .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not save the module."));
        }}
      >
        <AdminField label="Module name">
          <Input value={name} onChange={(event) => setName(event.target.value)} required />
        </AdminField>
        <AdminField label="Description">
          <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </AdminField>
        <Button type="submit">{editingId ? "Save module" : "Create module"}</Button>
      </form>
      <ul className="mt-4 space-y-3">
        {modules.map((module) => (
          <li key={module.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">
                  {module.name}
                  {module.archived ? ", Archived" : ""}
                </p>
                <p className="text-sm text-muted-foreground">{module.description || "No description"}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {module.activeQuestionCount} active / {module.questionCount} questions
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <AppLink
                  href={`/admin/question-bank/modules/${module.id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
                >
                  Open
                </AppLink>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingId(module.id);
                    setName(module.name);
                    setDescription(module.description);
                  }}
                >
                  Rename
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    void removeQbModuleFn({ data: { id: module.id } })
                      .then((result) => {
                        toast.success(result.archived ? "Module archived because a test uses it." : "Module deleted.");
                        reload();
                      })
                      .catch((caught: unknown) =>
                        toast.error(caught instanceof Error ? caught.message : "Could not delete the module."),
                      );
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </QuestionBankShell>
  );
}
