import { eq, inArray } from "drizzle-orm";

import { getDb } from "@/server/db";
import {
  qbAttemptAnswers,
  qbAttemptOptions,
  qbAttemptQuestions,
  qbAttempts,
  qbImportJobs,
  qbModules,
  qbOptions,
  qbQuestions,
  qbSections,
  qbTestModules,
  qbTests,
} from "@/server/schema";

const SAMPLE_TEST_NAMES = ["Aptitude Starter Test", "Hiring Screen Test"];
const SAMPLE_MODULE_NAME = "Aptitude";
const SAMPLE_MODULE_DESCRIPTION = "Sample percentages and basics for the question bank.";
const SAMPLE_SECTION_NAMES = ["Skills Practice", "Hiring Practice"];
const SAMPLE_DEMO_MODULE_NAME = "Demo";
const SAMPLE_DEMO_QUESTION = "What is 25% of 240?";

let seedReady: Promise<void> | null = null;

export async function seedQuestionBank() {
  if (!seedReady) {
    seedReady = clearSampleQuestionBank();
  }
  await seedReady;
}

async function deleteModuleWithQuestions(moduleId: string) {
  const db = await getDb();
  const questions = await db.select({ id: qbQuestions.id }).from(qbQuestions).where(eq(qbQuestions.moduleId, moduleId));
  const questionIds = questions.map((question) => question.id);
  if (questionIds.length > 0) {
    await db.delete(qbOptions).where(inArray(qbOptions.questionId, questionIds));
  }
  await db.delete(qbQuestions).where(eq(qbQuestions.moduleId, moduleId));
  await db.delete(qbImportJobs).where(eq(qbImportJobs.moduleId, moduleId));
  await db.delete(qbTestModules).where(eq(qbTestModules.moduleId, moduleId));
  await db.delete(qbModules).where(eq(qbModules.id, moduleId));
}

async function clearSampleQuestionBank() {
  const db = await getDb();
  const sampleTests = await db.select().from(qbTests).where(inArray(qbTests.name, SAMPLE_TEST_NAMES));

  for (const test of sampleTests) {
    const attempts = await db.select({ id: qbAttempts.id }).from(qbAttempts).where(eq(qbAttempts.testId, test.id));
    const attemptIds = attempts.map((attempt) => attempt.id);
    if (attemptIds.length > 0) {
      const attemptQuestions = await db
        .select({ id: qbAttemptQuestions.id })
        .from(qbAttemptQuestions)
        .where(inArray(qbAttemptQuestions.attemptId, attemptIds));
      const attemptQuestionIds = attemptQuestions.map((question) => question.id);
      if (attemptQuestionIds.length > 0) {
        await db.delete(qbAttemptAnswers).where(inArray(qbAttemptAnswers.attemptQuestionId, attemptQuestionIds));
        await db.delete(qbAttemptOptions).where(inArray(qbAttemptOptions.attemptQuestionId, attemptQuestionIds));
      }
      await db.delete(qbAttemptAnswers).where(inArray(qbAttemptAnswers.attemptId, attemptIds));
      await db.delete(qbAttemptQuestions).where(inArray(qbAttemptQuestions.attemptId, attemptIds));
      await db.delete(qbAttempts).where(inArray(qbAttempts.id, attemptIds));
    }
    await db.delete(qbTestModules).where(eq(qbTestModules.testId, test.id));
    await db.delete(qbTests).where(eq(qbTests.id, test.id));
  }

  const sampleModules = await db.select().from(qbModules).where(eq(qbModules.name, SAMPLE_MODULE_NAME));
  for (const module of sampleModules) {
    if (module.description !== SAMPLE_MODULE_DESCRIPTION) continue;
    await deleteModuleWithQuestions(module.id);
  }

  const demoModules = await db.select().from(qbModules).where(eq(qbModules.name, SAMPLE_DEMO_MODULE_NAME));
  for (const module of demoModules) {
    if (module.description.trim()) continue;
    const questions = await db.select().from(qbQuestions).where(eq(qbQuestions.moduleId, module.id));
    if (questions.every((question) => question.prompt === SAMPLE_DEMO_QUESTION)) {
      await deleteModuleWithQuestions(module.id);
    }
  }

  const sampleSections = await db.select().from(qbSections).where(inArray(qbSections.name, SAMPLE_SECTION_NAMES));
  for (const section of sampleSections) {
    const remaining = await db.select({ id: qbTests.id }).from(qbTests).where(eq(qbTests.sectionId, section.id)).limit(1);
    if (remaining.length === 0) {
      await db.delete(qbSections).where(eq(qbSections.id, section.id));
    }
  }
}
