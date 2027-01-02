import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { RequireAuth } from "@/components/app/RequireAuth";
import { selectClass } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseAuthSearch } from "@/lib/auth-path";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  validateSearch: parseAuthSearch,
  head: () => ({ meta: [{ title: "Onboarding | IQmath Technologies" }] }),
  component: OnboardingPage,
});

function OnboardingPage() {
  return (
    <RequireAuth>
      <OnboardingForm />
    </RequireAuth>
  );
}

function OnboardingForm() {
  const { user, updateProfile } = useSession();
  const { next } = Route.useSearch();
  const pushPath = usePushPath();
  const [college, setCollege] = useState(user?.college ?? "");
  const [goals, setGoals] = useState(user?.goals ?? "");
  const [role, setRole] = useState(user?.role ?? "student");

  return (
    <form
      className="container-page max-w-lg space-y-5 py-8 lg:py-12"
      onSubmit={(event) => {
        event.preventDefault();
        updateProfile({ college, goals, role, onboarded: true });
        pushPath(next ?? "/dashboard");
      }}
    >
      <div className="pb-2">
        <h1 className="text-3xl font-semibold text-balance text-navy">Tell us about you</h1>
        <p className="mt-2 text-pretty text-muted-foreground">
          This helps IQmath show relevant courses, practice and competitions on your dashboard.
        </p>
      </div>
      <label className="block text-sm font-medium text-navy">
        Role
        <select
          className={cn(selectClass, "mt-1.5 font-normal")}
          value={role}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "student" || value === "mentor" || value === "organizer") {
              setRole(value);
            }
          }}
        >
          <option value="student">Student</option>
          <option value="mentor">Mentor</option>
          <option value="organizer">Organizer</option>
        </select>
      </label>
      <label className="block text-sm font-medium text-navy">
        College or company
        <Input className="mt-1.5 font-normal" value={college} onChange={(event) => setCollege(event.target.value)} />
      </label>
      <label className="block text-sm font-medium text-navy">
        Goals
        <Input className="mt-1.5 font-normal" value={goals} onChange={(event) => setGoals(event.target.value)} />
      </label>
      <Button type="submit" size="xl" className="w-full">
        Save and continue
      </Button>
    </form>
  );
}
