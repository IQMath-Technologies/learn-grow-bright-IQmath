import { desc, eq } from "drizzle-orm";

import type { QbAttemptSummary } from "@/lib/qb-types";
import { isQbAttemptStatus } from "@/lib/qb-types";
import { getDb } from "@/server/db";
import { qbAttemptQuestions, qbAttempts, qbSections, qbTests } from "@/server/schema";

export async function listAdminAttempts(filters: {
  sectionId?: string | undefined;
  testId?: string | undefined;
  query?: string | undefined;
}): Promise<QbAttemptSummary[]> {
  const db = await getDb();
  const attempts = await db.select().from(qbAttempts).orderBy(desc(qbAttempts.startedAt));
  const tests = await db.select().from(qbTests);
  const sections = await db.select().from(qbSections);
  const questions = await db.select({ attemptId: qbAttemptQuestions.attemptId }).from(qbAttemptQuestions);
  const query = filters.query?.trim().toLowerCase() ?? "";

  return attempts.flatMap((attempt) => {
    if (!isQbAttemptStatus(attempt.status)) return [];
    const test = tests.find((entry) => entry.id === attempt.testId);
    if (!test) return [];
    if (filters.testId && test.id !== filters.testId) return [];
    if (filters.sectionId && test.sectionId !== filters.sectionId) return [];
    const section = sections.find((entry) => entry.id === test.sectionId);
    const haystack = `${attempt.candidateName} ${attempt.candidateEmail} ${test.name}`.toLowerCase();
    if (query && !haystack.includes(query)) return [];
    return [
      {
        id: attempt.id,
        testId: test.id,
        testName: test.name,
        sectionName: section?.name ?? "Section",
        candidateId: attempt.candidateId,
        candidateName: attempt.candidateName,
        candidateEmail: attempt.candidateEmail,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        score: attempt.score,
        total: questions.filter((question) => question.attemptId === attempt.id).length,
        percentage: attempt.percentage == null ? null : Number(attempt.percentage),
        passed: attempt.passed == null ? null : attempt.passed === 1,
        status: attempt.status,
      } satisfies QbAttemptSummary,
    ];
  });
}

export async function listCandidateAttempts(candidateId: string): Promise<QbAttemptSummary[]> {
  const rows = await listAdminAttempts({});
  return rows.filter((row) => row.candidateId === candidateId);
}

export async function attemptQuestionCount(attemptId: string) {
  const db = await getDb();
  const rows = await db
    .select({ id: qbAttemptQuestions.id })
    .from(qbAttemptQuestions)
    .where(eq(qbAttemptQuestions.attemptId, attemptId));
  return rows.length;
}
