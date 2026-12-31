import { and, asc, eq, inArray } from "drizzle-orm";

import { didPass, endsAtIso, isAttemptExpired, percentageScore, shuffleItems } from "@/lib/qb-score";
import type {
  QbAttemptPlayer,
  QbAttemptResult,
  QbPublishedTest,
  QbReviewQuestion,
} from "@/lib/qb-types";
import { isQbTestStatus } from "@/lib/qb-types";
import { getDb } from "@/server/db";
import { asBool, nowIso, randomIndex } from "@/server/qb-helpers";
import { listCandidateAttempts } from "@/server/qb-results";
import { seedQuestionBank } from "@/server/qb-seed";
import {
  qbAttemptAnswers,
  qbAttemptOptions,
  qbAttemptQuestions,
  qbAttempts,
  qbModules,
  qbOptions,
  qbQuestions,
  qbSections,
  qbTestModules,
  qbTests,
} from "@/server/schema";

export interface CandidateIdentity {
  id: string;
  name: string;
  email: string;
}

function requireCandidate(candidate: CandidateIdentity) {
  if (!candidate.id.trim() || !candidate.email.trim()) throw new Error("Sign in to take this test.");
  return {
    id: candidate.id.trim(),
    name: candidate.name.trim() || "Candidate",
    email: candidate.email.trim().toLowerCase(),
  };
}

export async function listPublishedTests(): Promise<QbPublishedTest[]> {
  await seedQuestionBank();
  const db = await getDb();
  const tests = await db.select().from(qbTests).where(eq(qbTests.status, "published"));
  const sections = await db.select().from(qbSections).orderBy(asc(qbSections.displayOrder));
  const links = await db.select().from(qbTestModules);
  return tests
    .flatMap((test) => {
      const section = sections.find((entry) => entry.id === test.sectionId);
      if (!section) return [];
      return [
        {
          id: test.id,
          name: test.name,
          sectionId: section.id,
          sectionName: section.name,
          durationMinutes: test.durationMinutes,
          passPercent: test.passPercent,
          questionCount: links
            .filter((link) => link.testId === test.id)
            .reduce((sum, link) => sum + link.questionCount, 0),
        } satisfies QbPublishedTest,
      ];
    })
    .toSorted((left, right) => {
      const leftSection = sections.find((section) => section.id === left.sectionId)?.displayOrder ?? 0;
      const rightSection = sections.find((section) => section.id === right.sectionId)?.displayOrder ?? 0;
      return leftSection - rightSection || left.name.localeCompare(right.name);
    });
}

async function loadAttempt(attemptId: string) {
  const db = await getDb();
  const attempts = await db.select().from(qbAttempts).where(eq(qbAttempts.id, attemptId)).limit(1);
  const attempt = attempts[0];
  if (!attempt) throw new Error("Attempt not found.");
  const tests = await db.select().from(qbTests).where(eq(qbTests.id, attempt.testId)).limit(1);
  const test = tests[0];
  if (!test || !isQbTestStatus(test.status)) throw new Error("Test not found.");
  return { attempt, test };
}

async function submitAttemptInternal(attemptId: string) {
  const db = await getDb();
  const { attempt, test } = await loadAttempt(attemptId);
  if (attempt.status === "submitted") return attempt.id;
  const questions = await db
    .select()
    .from(qbAttemptQuestions)
    .where(eq(qbAttemptQuestions.attemptId, attemptId))
    .orderBy(asc(qbAttemptQuestions.sortOrder));
  const answers = await db.select().from(qbAttemptAnswers).where(eq(qbAttemptAnswers.attemptId, attemptId));
  const questionIds = questions.map((question) => question.id);
  const options = questionIds.length === 0
    ? []
    : await db
        .select()
        .from(qbAttemptOptions)
        .where(inArray(qbAttemptOptions.attemptQuestionId, questionIds));
  let score = 0;
  for (const question of questions) {
    const answer = answers.find((entry) => entry.attemptQuestionId === question.id);
    const selected = options.find(
      (option) => option.attemptQuestionId === question.id && option.optionId === answer?.selectedOptionId,
    );
    const correct = selected?.isCorrect === 1;
    if (correct) score += 1;
    if (answer) {
      await db
        .update(qbAttemptAnswers)
        .set({ isCorrect: correct ? 1 : 0 })
        .where(eq(qbAttemptAnswers.id, answer.id));
    }
  }
  const percentage = percentageScore(score, questions.length);
  await db
    .update(qbAttempts)
    .set({
      status: "submitted",
      submittedAt: nowIso(),
      score,
      percentage: percentage.toFixed(2),
      passed: didPass(percentage, test.passPercent) ? 1 : 0,
    })
    .where(eq(qbAttempts.id, attemptId));
  return attemptId;
}

export async function startAttempt(testId: string, candidateInput: CandidateIdentity) {
  await seedQuestionBank();
  const candidate = requireCandidate(candidateInput);
  const db = await getDb();
  const tests = await db.select().from(qbTests).where(eq(qbTests.id, testId)).limit(1);
  const test = tests[0];
  if (!test || test.status !== "published") throw new Error("This test is not available.");

  const open = await db
    .select()
    .from(qbAttempts)
    .where(and(eq(qbAttempts.testId, testId), eq(qbAttempts.candidateId, candidate.id), eq(qbAttempts.status, "in_progress")))
    .limit(1);
  const current = open[0];
  if (current) {
    if (isAttemptExpired(current.startedAt, test.durationMinutes)) {
      await submitAttemptInternal(current.id);
    } else {
      return { attemptId: current.id, submitted: false as const };
    }
  }

  const links = await db.select().from(qbTestModules).where(eq(qbTestModules.testId, testId));
  const selected: Array<{
    questionId: string;
    prompt: string;
    explanation: string;
    options: Array<{ optionId: string; text: string; isCorrect: boolean }>;
  }> = [];

  for (const link of links) {
    const moduleRows = await db.select().from(qbModules).where(eq(qbModules.id, link.moduleId)).limit(1);
    if (!moduleRows[0] || moduleRows[0].archived === 1) throw new Error("A module on this test is unavailable.");
    const questions = await db
      .select()
      .from(qbQuestions)
      .where(and(eq(qbQuestions.moduleId, link.moduleId), eq(qbQuestions.active, 1)));
    if (questions.length < link.questionCount) throw new Error("This test does not have enough active questions.");
    const picked = shuffleItems(questions, randomIndex).slice(0, link.questionCount);
    for (const question of picked) {
      const options = await db.select().from(qbOptions).where(eq(qbOptions.questionId, question.id));
      const ordered = asBool(test.shuffleOptions)
        ? shuffleItems(options, randomIndex)
        : options.toSorted((left, right) => left.sortOrder - right.sortOrder);
      selected.push({
        questionId: question.id,
        prompt: question.text,
        explanation: question.explanation,
        options: ordered.map((option) => ({
          optionId: option.id,
          text: option.text,
          isCorrect: asBool(option.isCorrect),
        })),
      });
    }
  }

  const attemptId = crypto.randomUUID();
  const startedAt = nowIso();
  await db.insert(qbAttempts).values({
    id: attemptId,
    testId,
    candidateId: candidate.id,
    candidateName: candidate.name,
    candidateEmail: candidate.email,
    startedAt,
    submittedAt: null,
    score: null,
    percentage: null,
    passed: null,
    status: "in_progress",
  });

  const shuffledQuestions = shuffleItems(selected, randomIndex);
  for (const [index, question] of shuffledQuestions.entries()) {
    const attemptQuestionId = crypto.randomUUID();
    await db.insert(qbAttemptQuestions).values({
      id: attemptQuestionId,
      attemptId,
      questionId: question.questionId,
      prompt: question.prompt,
      explanation: question.explanation,
      sortOrder: index,
    });
    await db.insert(qbAttemptOptions).values(
      question.options.map((option, optionIndex) => ({
        id: crypto.randomUUID(),
        attemptQuestionId,
        optionId: option.optionId,
        text: option.text,
        isCorrect: option.isCorrect ? 1 : 0,
        sortOrder: optionIndex,
      })),
    );
    await db.insert(qbAttemptAnswers).values({
      id: crypto.randomUUID(),
      attemptId,
      attemptQuestionId,
      selectedOptionId: null,
      isCorrect: null,
    });
  }

  return { attemptId, submitted: false as const };
}

export async function getAttemptPlayer(attemptId: string, candidateInput: CandidateIdentity): Promise<QbAttemptPlayer> {
  const candidate = requireCandidate(candidateInput);
  const { attempt, test } = await loadAttempt(attemptId);
  if (attempt.candidateId !== candidate.id) throw new Error("You can open only your own attempts.");
  if (attempt.status === "submitted" || isAttemptExpired(attempt.startedAt, test.durationMinutes)) {
    await submitAttemptInternal(attemptId);
    throw new Error("This attempt is already submitted.");
  }
  const db = await getDb();
  const questions = await db
    .select()
    .from(qbAttemptQuestions)
    .where(eq(qbAttemptQuestions.attemptId, attemptId))
    .orderBy(asc(qbAttemptQuestions.sortOrder));
  const questionIds = questions.map((question) => question.id);
  const options = questionIds.length === 0
    ? []
    : await db
        .select()
        .from(qbAttemptOptions)
        .where(inArray(qbAttemptOptions.attemptQuestionId, questionIds));
  const answers = await db.select().from(qbAttemptAnswers).where(eq(qbAttemptAnswers.attemptId, attemptId));
  return {
    attemptId,
    testId: test.id,
    testName: test.name,
    durationMinutes: test.durationMinutes,
    startedAt: attempt.startedAt,
    endsAt: endsAtIso(attempt.startedAt, test.durationMinutes),
    questions: questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      selectedOptionId: answers.find((answer) => answer.attemptQuestionId === question.id)?.selectedOptionId ?? null,
      options: options
        .filter((option) => option.attemptQuestionId === question.id)
        .toSorted((left, right) => left.sortOrder - right.sortOrder)
        .map((option) => ({ id: option.optionId, text: option.text })),
    })),
  };
}

export async function saveAttemptAnswer(
  attemptId: string,
  attemptQuestionId: string,
  selectedOptionId: string | null,
  candidateInput: CandidateIdentity,
) {
  const candidate = requireCandidate(candidateInput);
  const { attempt, test } = await loadAttempt(attemptId);
  if (attempt.candidateId !== candidate.id) throw new Error("You can open only your own attempts.");
  if (attempt.status === "submitted") throw new Error("This attempt is already submitted.");
  if (isAttemptExpired(attempt.startedAt, test.durationMinutes)) {
    await submitAttemptInternal(attemptId);
    throw new Error("Time is up. The test was submitted.");
  }
  const db = await getDb();
  const answers = await db
    .select()
    .from(qbAttemptAnswers)
    .where(and(eq(qbAttemptAnswers.attemptId, attemptId), eq(qbAttemptAnswers.attemptQuestionId, attemptQuestionId)))
    .limit(1);
  const answer = answers[0];
  if (!answer) throw new Error("Question not found on this attempt.");
  if (selectedOptionId) {
    const options = await db
      .select()
      .from(qbAttemptOptions)
      .where(eq(qbAttemptOptions.attemptQuestionId, attemptQuestionId));
    if (!options.some((option) => option.optionId === selectedOptionId)) {
      throw new Error("Choose an option from this question.");
    }
  }
  await db.update(qbAttemptAnswers).set({ selectedOptionId }).where(eq(qbAttemptAnswers.id, answer.id));
  return { ok: true as const };
}

export async function submitAttempt(attemptId: string, candidateInput: CandidateIdentity) {
  const candidate = requireCandidate(candidateInput);
  const { attempt } = await loadAttempt(attemptId);
  if (attempt.candidateId !== candidate.id) throw new Error("You can open only your own attempts.");
  await submitAttemptInternal(attemptId);
  return { attemptId };
}

export async function getAttemptResult(attemptId: string, candidateInput: CandidateIdentity): Promise<QbAttemptResult> {
  const candidate = requireCandidate(candidateInput);
  const { attempt, test } = await loadAttempt(attemptId);
  if (attempt.candidateId !== candidate.id) throw new Error("You can open only your own attempts.");
  if (attempt.status !== "submitted") {
    if (isAttemptExpired(attempt.startedAt, test.durationMinutes)) await submitAttemptInternal(attemptId);
    else throw new Error("Submit the test to see the result.");
  }
  const db = await getDb();
  const fresh = await loadAttempt(attemptId);
  const sections = await db.select().from(qbSections).where(eq(qbSections.id, test.sectionId)).limit(1);
  const questions = await db
    .select()
    .from(qbAttemptQuestions)
    .where(eq(qbAttemptQuestions.attemptId, attemptId))
    .orderBy(asc(qbAttemptQuestions.sortOrder));
  const questionIds = questions.map((question) => question.id);
  const options = questionIds.length === 0
    ? []
    : await db
        .select()
        .from(qbAttemptOptions)
        .where(inArray(qbAttemptOptions.attemptQuestionId, questionIds));
  const answers = await db.select().from(qbAttemptAnswers).where(eq(qbAttemptAnswers.attemptId, attemptId));
  const showAnswers = asBool(test.showAnswers);
  const review: QbReviewQuestion[] = questions.map((question) => {
    const answer = answers.find((entry) => entry.attemptQuestionId === question.id);
    const questionOptions = options
      .filter((option) => option.attemptQuestionId === question.id)
      .toSorted((left, right) => left.sortOrder - right.sortOrder);
    return {
      id: question.id,
      prompt: question.prompt,
      explanation: showAnswers ? question.explanation : "",
      unanswered: !answer?.selectedOptionId,
      correct: answer?.isCorrect === 1,
      options: questionOptions.map((option) => ({
        id: option.optionId,
        text: option.text,
        isCorrect: showAnswers ? asBool(option.isCorrect) : false,
        selected: option.optionId === answer?.selectedOptionId,
      })),
    };
  });
  return {
    attemptId,
    testId: test.id,
    testName: test.name,
    sectionName: sections[0]?.name ?? "Section",
    score: fresh.attempt.score ?? 0,
    total: questions.length,
    percentage: Number(fresh.attempt.percentage ?? "0"),
    passed: fresh.attempt.passed === 1,
    passPercent: test.passPercent,
    showAnswers,
    submittedAt: fresh.attempt.submittedAt ?? nowIso(),
    questions: review,
  };
}

export async function listOwnAttempts(candidateInput: CandidateIdentity) {
  const candidate = requireCandidate(candidateInput);
  await seedQuestionBank();
  return listCandidateAttempts(candidate.id);
}
