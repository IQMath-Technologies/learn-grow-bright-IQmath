import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdminRoute } from "@/lib/admin-guard";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";
import { readExtras, writeExtras, type PromoCode } from "@/lib/lms-extras";

export const Route = createFileRoute("/admin/promo-codes")({
  beforeLoad: () => requireAdminRoute("/admin/promo-codes"),
  head: () => ({ meta: [{ title: "Promo codes | IQmath Technologies" }] }),
  component: PromoCodesPage,
});

function PromoCodesPage() {
  const { overrides } = useCatalog();
  const courses = managedCatalog(overrides).filter((item) => item.kind === "course");
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("10");
  const [courseId, setCourseId] = useState("");
  const [maxUses, setMaxUses] = useState("0");
  const [validUntil, setValidUntil] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    setPromos(readExtras().promos);
  }, []);

  const persist = (next: PromoCode[]) => {
    const extras = readExtras();
    writeExtras({ ...extras, promos: next });
    setPromos(next);
  };

  return (
    <AdminShell title="Promo codes">
      <form
        className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          const value = Number(discountValue);
          if (!code.trim()) {
            toast.error("Enter a code.");
            return;
          }
          if (discountType === "percent" && (value < 1 || value > 100)) {
            toast.error("Percent discounts must be between 1 and 100.");
            return;
          }
          if (discountType === "fixed" && value < 1) {
            toast.error("Fixed discounts must be at least 1.");
            return;
          }
          persist([
            {
              id: crypto.randomUUID(),
              code: code.trim().toUpperCase(),
              discountType,
              discountValue: value,
              courseId: courseId || null,
              maxUses: Number(maxUses) || 0,
              uses: 0,
              isActive: true,
              validUntil,
              note: note.trim(),
            },
            ...promos,
          ]);
          setCode("");
          toast.success("Promo code saved.");
        }}
      >
        <AdminField label="Code">
          <Input value={code} onChange={(event) => setCode(event.target.value)} required />
        </AdminField>
        <AdminField label="Discount type">
          <select
            className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
            value={discountType}
            onChange={(event) => {
              if (event.target.value === "percent" || event.target.value === "fixed") setDiscountType(event.target.value);
            }}
          >
            <option value="percent">Percent</option>
            <option value="fixed">Fixed</option>
          </select>
        </AdminField>
        <AdminField label="Discount">
          <Input value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} />
        </AdminField>
        <AdminField label="Course">
          <select
            className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
          >
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Max uses">
          <Input value={maxUses} onChange={(event) => setMaxUses(event.target.value)} placeholder="0 = unlimited" />
        </AdminField>
        <AdminField label="Valid until">
          <Input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} />
        </AdminField>
        <AdminField label="Note">
          <Input value={note} onChange={(event) => setNote(event.target.value)} />
        </AdminField>
        <Button type="submit">Create promo</Button>
      </form>
      <ul className="mt-4 space-y-2">
        {promos.map((promo) => (
          <li key={promo.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-4">
            <p className="text-sm">
              {promo.code}, {promo.discountType} {promo.discountValue}, {promo.isActive ? "Active" : "Off"}, used{" "}
              {promo.uses}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  persist(promos.map((entry) => (entry.id === promo.id ? { ...entry, isActive: !entry.isActive } : entry)))
                }
              >
                {promo.isActive ? "Disable" : "Enable"}
              </Button>
              <Button type="button" variant="outline" onClick={() => persist(promos.filter((entry) => entry.id !== promo.id))}>
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
