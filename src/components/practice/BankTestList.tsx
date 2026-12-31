import { useEffect, useMemo, useState } from "react";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import type { Surface } from "@/lib/app-path";
import { bankPath } from "@/lib/qb-client";
import { listPublishedQbTestsFn } from "@/lib/qb.functions";
import { practiceKindForSection, type QbPublishedTest } from "@/lib/qb-types";
import { loginPath } from "@/lib/auth-path";
import { useSession } from "@/lib/session";

export function BankTestList({
  kind,
  surface = "public",
  heading = "Published tests",
}: {
  kind?: "skill" | "hiring" | "test";
  surface?: Surface;
  heading?: string;
}) {
  const { user } = useSession();
  const [tests, setTests] = useState<QbPublishedTest[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void listPublishedQbTestsFn()
      .then(setTests)
      .catch(() => setTests([]))
      .finally(() => setReady(true));
  }, []);

  const visible = useMemo(
    () => (kind ? tests.filter((test) => practiceKindForSection(test.sectionName) === kind) : tests),
    [kind, tests],
  );

  if (!ready) return <LinesPlaceholder />;
  if (visible.length === 0) {
    return kind ? null : <EmptyState title="No published tests" note="Ask an admin to publish a question-bank test." />;
  }

  const groups = new Map<string, QbPublishedTest[]>();
  for (const test of visible) {
    const current = groups.get(test.sectionName) ?? [];
    current.push(test);
    groups.set(test.sectionName, current);
  }

  return (
    <section className="mt-8 lg:mt-12">
      <h2 className="text-2xl font-semibold text-navy">{heading}</h2>
      <div className="mt-4 space-y-6">
        {[...groups.entries()].map(([section, sectionTests]) => (
          <div key={section}>
            <h3 className="font-semibold text-navy">{section}</h3>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {sectionTests.map((test) => {
                const href = user
                  ? bankPath(`/practice/bank/${test.id}`, surface)
                  : loginPath(bankPath(`/practice/bank/${test.id}`, surface));
                return (
                  <article key={test.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
                    <p className="text-lg font-semibold text-navy">{test.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {test.questionCount} questions, {test.durationMinutes} min, pass mark {test.passPercent}%
                    </p>
                    <AppLink
                      href={href}
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
                    >
                      {user ? "Start test" : "Sign in to start"}
                    </AppLink>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
