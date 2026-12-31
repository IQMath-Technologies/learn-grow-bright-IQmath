import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActivity } from "@/lib/activity";
import type { CatalogItem } from "@/lib/catalog";
import { consumePromo, validatePromo } from "@/lib/lms-extras";
import { usePushPath } from "@/lib/nav";
import { pricesPublic } from "@/lib/plans";

export function CourseEnrollExtras({ item }: { item: CatalogItem }) {
  const activity = useActivity();
  const pushPath = usePushPath();
  const [code, setCode] = useState("");
  const enrolled = activity.state.enrolled.includes(item.id);

  // A trial or a promo code only makes sense once there is something to pay.
  if (!pricesPublic || item.kind !== "course" || enrolled) return null;

  return (
    <>
      {item.priceInr > 0 ? (
        <Button
          type="button"
          size="xl"
          variant="outline"
          className="w-full"
          onClick={() => {
            activity.enrollTrial(item.id, item.title);
            toast.success("7-day trial started.");
            pushPath(`/dashboard/catalog/learn/courses/${item.slug}?tab=Modules`);
          }}
        >
          Start 7-day trial
        </Button>
      ) : null}
      <form
        className="mt-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const result = validatePromo(code, item.id, item.priceInr, Date.now());
          if (result.error) {
            toast.error(result.error);
            return;
          }
          if (result.promoId) consumePromo(result.promoId);
          activity.enroll(item.id, item.title);
          toast.success(result.price === 0 ? "Promo applied. Course unlocked." : `Promo applied. Pay ₹${result.price}.`);
          pushPath(`/dashboard/catalog/learn/courses/${item.slug}?tab=Modules`);
        }}
      >
        <Input
          className="h-11 min-w-0 lg:h-11"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-label="Promo code"
          placeholder="Promo code"
        />
        <Button type="submit" variant="outline" className="h-11 lg:h-11">
          Apply
        </Button>
      </form>
    </>
  );
}
