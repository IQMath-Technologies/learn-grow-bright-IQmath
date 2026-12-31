import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Button } from "@/components/ui/button";
import { planLabel, planOffers, type PlanOffer } from "@/lib/plans";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/dashboard/billing")({
  head: () => ({ meta: [{ title: "Plans & Billing | IQmath Technologies" }] }),
  component: BillingPage,
});

const billingPeriods = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
] as const;

function BillingPage() {
  const { user, updateProfile } = useSession();
  const [yearly, setYearly] = useState(false);

  const choose = (plan: PlanOffer) => {
    updateProfile({ plan: plan.id });
    toast.success(`${plan.name} is active in this demo. Connect Razorpay for live payments.`);
  };

  return (
    <DashboardShell title="Plans & Billing">
      <p className="-mt-3 max-w-[40rem] text-pretty text-muted-foreground">
        Sample prices for this demo. Razorpay is not connected yet, so plan changes are simulated here.
      </p>
      <p className="mt-2 font-medium text-navy">Current plan: {planLabel(user?.plan)}</p>
      <div className="mt-6">
        <ToggleChips
          label="How often you pay"
          options={billingPeriods}
          value={yearly ? "yearly" : "monthly"}
          onChange={(period) => setYearly(period === "yearly")}
        />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3 lg:gap-5">
        {planOffers.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly;
          const active = user?.plan === plan.id;
          return (
            <article
              key={plan.id}
              className={`flex flex-col rounded-2xl border bg-card p-5 lg:p-6 ${
                active ? "border-primary ring-2 ring-primary/15" : "border-border"
              }`}
            >
              <h2 className="text-xl font-semibold text-navy">{plan.name}</h2>
              <p className="mt-2 text-3xl font-semibold text-navy">
                {price === 0 ? "₹0" : `₹${price}`}
                <span className="ml-1 text-sm font-medium text-muted-foreground">
                  {price === 0 ? "" : yearly ? "/ year" : "/ month"}
                </span>
              </p>
              <p className="mt-3 text-pretty text-navy">{plan.summary}</p>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{plan.access}</p>
              <ul className="mt-4 mb-6 space-y-2 text-sm text-navy">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                size="xl"
                className="mt-auto w-full"
                variant={active ? "outline" : "default"}
                disabled={active}
                onClick={() => choose(plan)}
              >
                {active ? `${plan.name} is active` : plan.id === "free" ? "Switch to Base" : `Choose ${plan.name}`}
              </Button>
            </article>
          );
        })}
      </div>
    </DashboardShell>
  );
}
