import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdminRoute } from "@/lib/admin-guard";
import { listQbSectionsFn, removeQbSectionFn, saveQbSectionFn } from "@/lib/qb.functions";
import type { QbSectionRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/sections")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/sections"),
  head: () => ({ meta: [{ title: "Question bank sections | IQmath Technologies" }] }),
  component: SectionsPage,
});

function SectionsPage() {
  const [sections, setSections] = useState<QbSectionRecord[]>([]);
  const [name, setName] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);

  const reload = () => {
    void listQbSectionsFn()
      .then(setSections)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load sections."));
  };

  useEffect(() => {
    reload();
  }, []);

  return (
    <QuestionBankShell title="Sections">
      <form
        className="grid items-end gap-4 rounded-2xl border border-border bg-card p-5 lg:p-6 sm:grid-cols-[1fr_8rem_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void saveQbSectionFn({ data: { id: editingId ?? undefined, name, displayOrder } })
            .then(() => {
              toast.success(editingId ? "Section updated." : "Section created.");
              setName("");
              setDisplayOrder(sections.length + 1);
              setEditingId(null);
              reload();
            })
            .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not save the section."));
        }}
      >
        <AdminField label="Section name">
          <Input value={name} onChange={(event) => setName(event.target.value)} required />
        </AdminField>
        <AdminField label="Display order">
          <Input
            type="number"
            value={displayOrder}
            onChange={(event) => setDisplayOrder(Number(event.target.value))}
          />
        </AdminField>
        <Button type="submit">{editingId ? "Save" : "Add section"}</Button>
      </form>
      <ul className="mt-4 space-y-3">
        {sections.map((section) => (
          <li key={section.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
            <div>
              <p className="font-semibold text-navy">{section.name}</p>
              <p className="text-sm text-muted-foreground">Order {section.displayOrder}</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingId(section.id);
                  setName(section.name);
                  setDisplayOrder(section.displayOrder);
                }}
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  void removeQbSectionFn({ data: { id: section.id } })
                    .then(() => {
                      toast.success("Section deleted.");
                      reload();
                    })
                    .catch((caught: unknown) =>
                      toast.error(caught instanceof Error ? caught.message : "Could not delete the section."),
                    );
                }}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </QuestionBankShell>
  );
}
