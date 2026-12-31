import { useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadBase64File, fileToBase64, XLSX_MIME } from "@/lib/qb-client";
import { confirmQbImportFn, downloadQbTemplateFn, previewQbImportFn } from "@/lib/qb.functions";
import type { QbImportPreview } from "@/lib/qb-types";

export function QuestionImportPanel({ moduleId, onImported }: { moduleId: string; onImported: () => void }) {
  const [preview, setPreview] = useState<QbImportPreview | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 lg:p-6">
      <h2 className="text-xl font-semibold text-navy">Excel import</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Download the template, fill Question, Option A, Option B, optional C/D, Correct Answer and Explanation, then upload it
        to this module.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void downloadQbTemplateFn()
              .then((file) => downloadBase64File(file.fileName, file.base64, XLSX_MIME))
              .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not download the template."));
          }}
        >
          Download template
        </Button>
        <AdminField label="Excel file">
          <Input
            type="file"
            accept=".xlsx"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setBusy(true);
              void fileToBase64(file)
                .then((base64) => previewQbImportFn({ data: { moduleId, fileName: file.name, base64 } }))
                .then(setPreview)
                .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not read the file."))
                .finally(() => setBusy(false));
            }}
          />
        </AdminField>
      </div>
      {busy ? <p className="mt-3 text-sm text-muted-foreground">Checking rows…</p> : null}
      {preview ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-navy">
            {preview.validCount} valid, {preview.errorCount} errors, {preview.duplicateCount} duplicates
          </p>
          <div className="max-h-72 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Question</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber} className="border-t border-border">
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2">{row.question || "—"}</td>
                    <td className="px-3 py-2">
                      {row.status}
                      {row.reason ? `, ${row.reason}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            disabled={preview.validCount === 0}
            onClick={() => {
              void confirmQbImportFn({ data: { jobId: preview.jobId } })
                .then((result) => {
                  toast.success(`Saved ${result.saved} questions.`);
                  setPreview(null);
                  onImported();
                })
                .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not save the import."));
            }}
          >
            Save valid questions
          </Button>
        </div>
      ) : null}
    </section>
  );
}
