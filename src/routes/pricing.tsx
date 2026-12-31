import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";

import { TextPageTitle } from "@/components/common/ContentPage";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/auth-path";
import { usePushPath } from "@/lib/nav";
import { planOffers, pricesPublic, priceText } from "@/lib/plans";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Pricing | IQmath Technologies" }] }),
  component: PricingPage,
});

function PricingPage() {
  const { user } = useSession();
  const pushPath = usePushPath();
  const [yearly, setYearly] = useState(false);

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <TextPageTitle
          title="Pricing"
          {...(pricesPublic ? {} : { intro: "Every plan is free for now." })}
        />
        {pricesPublic ? (
          <ToggleChips
            label="Billing period"
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "yearly", label: "Yearly" },
            ]}
            value={yearly ? "yearly" : "monthly"}
            onChange={(period) => setYearly(period === "yearly")}
          />
        ) : null}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3 lg:mt-12 lg:gap-5">
        {planOffers.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly;
          const free = plan.id === "free";
          return (
            <article
              key={plan.id}
              className={cn(
                "flex flex-col rounded-2xl p-5 lg:p-6",
                plan.id === "pro" ? "bg-primary text-primary-foreground" : "bg-primary-soft text-navy",
              )}
            >
              <h2 className="text-lg font-semibold text-current">{plan.name}</h2>
              <p className="mt-2 text-4xl font-semibold tabular-nums">{priceText(price)}</p>
              {pricesPublic ? (
                <p className="mt-1 text-sm opacity-80">{free ? "No payment needed" : yearly ? "a year" : "a month"}</p>
              ) : null}
              <Button
                type="button"
                size="xl"
                variant={plan.id === "pro" ? "secondary" : free ? "outline" : "default"}
                className="mt-5"
                onClick={() => pushPath(user ? "/dashboard/billing" : free ? "/signup" : loginPath("/dashboard/billing"))}
              >
                {user ? "See my plan" : free ? "Create an account" : "Log in to choose"}
              </Button>
              <p className="mt-6 font-medium text-pretty">{plan.summary}</p>
              <p className="mt-2 text-sm text-pretty opacity-80">{plan.access}</p>
              <ul className="mt-4 space-y-3 text-sm">
                {plan.features.map((point) => (
                  <li key={point} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
