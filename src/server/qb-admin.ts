import { and, asc, desc, eq, like } from "drizzle-orm";

import {
  normalizeQuestionText,
  optionsFromImportRow,
  validateImportRow,
  type QbImportSourceRow,
} from "@/lib/qb-import";
import type {
  QbDashboardCounts,
  QbImportPreview,
  QbModuleRecord,
  QbQuestionRecord,
  QbSectionRecord,
  QbTestRecord,
} from "@/lib/qb-types";
import { isQbTestStatus } from "@/lib/qb-types";
import { writeAdminActivity } from "@/server/admin-activity";
import { requireAdminSession } from "@/server/admin-session";
import { getDb } from "@/server/db";
import { buildQuestionTemplate, buildResultsWorkbook, readQuestionWorkbook } from "@/server/qb-excel";
import { asBool, asFlag, nowIso, requireText } from "@/server/qb-helpers";
import { seedQuestionBank } from "@/server/qb-seed";
import {
  qbImportJobs,
  qbModules,
  qbOptions,
  qbQuestions,
  qbSections,
  qbTestModules,
  qbTests,
} from "@/server/schema";
import { listAdminAttempts } from "@/server/qb-results";

const MAX_FILE_BYTES = 2 * 1024 * 1024;

async function requireBankAdmin() {
  await seedQuestionBank();
  return requireAdminSession(["super_admin", "content_editor"]);
}

export async function getQuestionBankCounts(): Promise<QbDashboardCounts> {
  await requireBankAdmin();
  const db = await getDb();
  const modules = await db.select({ id: qbModules.id }).from(qbModules);
  const questions = await db.select({ id: qbQuestions.id }).from(qbQuestions);
  const tests = await db.select({ id: qbTests.id }).from(qbTests);
  const attempts = await listAdminAttempts({});
  return {
    modules: modules.length,
    questions: questions.length,
    tests: tests.length,
    attempts: attempts.filter((attempt) => attempt.status === "submitted").length,
  };
}

export async function listModules(): Promise<QbModuleRecord[]> {
  await requireBankAdmin();
  const db = await getDb();
  const modules = await db.select().from(qbModules).orderBy(asc(qbModules.name));
  const questions = await db.select().from(qbQuestions);
  return modules.map((module) => {
    const owned = questions.filter((question) => question.moduleId === module.id);
    return {
      id: module.id,
      name: module.name,
      description: module.description,
      archived: asBool(module.archived),
      questionCount: owned.length,
      activeQuestionCount: owned.filter((question) => question.active === 1).length,
    };
  });
}

export async function saveModule(input: { id?: string | undefined; name: string; description: string }) {
  const actor = await requireBankAdmin();
  const db = await getDb();
  const name = requireText(input.name, "Module name");
  const description = input.description.trim();
  const stamp = nowIso();
  if (input.id) {
    await db.update(qbModules).set({ name, description, updatedAt: stamp }).where(eq(qbModules.id, input.id));
    await writeAdminActivity({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "update",
      entityType: "qb_module",
      entityId: input.id,
      detail: name,
    });
    return { id: input.id };
  }
  const id = crypto.randomUUID();
  await db.insert(qbModules).values({ id, name, description, archived: 0, createdAt: stamp, updatedAt: stamp });
  await writeAdminActivity({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "create",
    entityType: "qb_module",
    entityId: id,
    detail: name,
  });
  return { id };
}

export async function removeModule(id: string) {
  const actor = await requireBankAdmin();
  const db = await getDb();
  const used = await db.select({ id: qbTestModules.id }).from(qbTestModules).where(eq(qbTestModules.moduleId, id)).limit(1);
  if (used.length > 0) {
    await db.update(qbModules).set({ archived: 1, updatedAt: nowIso() }).where(eq(qbModules.id, id));
    await writeAdminActivity({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "archive",
      entityType: "qb_module",
      entityId: id,
    });
    return { archived: true as const };
  }
  const questions = await db.select({ id: qbQuestions.id }).from(qbQuestions).where(eq(qbQuestions.moduleId, id));
  for (const question of questions) {
    await db.delete(qbOptions).where(eq(qbOptions.questionId, question.id));
  }
  await db.delete(qbQuestions).where(eq(qbQuestions.moduleId, id));
  await db.delete(qbModules).where(eq(qbModules.id, id));
  await writeAdminActivity({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "delete",
    entityType: "qb_module",
    entityId: id,
  });
  return { archived: false as const };
}

export async function listModuleQuestions(moduleId: string, query: string): Promise<QbQuestionRecord[]> {
  await requireBankAdmin();
  const db = await getDb();
  const questions = query.trim()
    ? await db
        .select()
        .from(qbQuestions)
        .where(and(eq(qbQuestions.moduleId, moduleId), like(qbQuestions.text, `%${query.trim()}%`)))
        .orderBy(desc(qbQuestions.updatedAt))
    : await db.select().from(qbQuestions).where(eq(qbQuestions.moduleId, moduleId)).orderBy(desc(qbQuestions.updatedAt));
  const options = await db.select().from(qbOptions);
  return questions.map((question) => ({
    id: question.id,
    moduleId: question.moduleId,
    text: question.text,
    explanation: question.explanation,
    active: asBool(question.active),
    options: options
      .filter((option) => option.questionId === question.id)
      .toSorted((left, right) => left.sortOrder - right.sortOrder)
      .map((option) => ({
        id: option.id,
        text: option.text,
        isCorrect: asBool(option.isCorrect),
        sortOrder: option.sortOrder,
      })),
  }));
}

export async function saveQuestion(input: {
  id?: string | undefined;
  moduleId: string;
  text: string;
  explanation: string;
  active: boolean;
  options: Array<{ text: string; isCorrect: boolean }>;
}) {
  await requireBankAdmin();
  const db = await getDb();
  const text = requireText(input.text, "Question");
  const options = input.options.map((option) => ({ ...option, text: option.text.trim() })).filter((option) => option.text);
  if (options.length < 2) throw new Error("Add at least two options.");
  if (options.filter((option) => option.isCorrect).length !== 1) throw new Error("Mark exactly one correct option.");
  const stamp = nowIso();
  const questionId = input.id ?? crypto.randomUUID();
  if (input.id) {
    await db
      .update(qbQuestions)
      .set({ text, explanation: input.explanation.trim(), active: asFlag(input.active), updatedAt: stamp })
      .where(eq(qbQuestions.id, input.id));
    await db.delete(qbOptions).where(eq(qbOptions.questionId, input.id));
  } else {
    await db.insert(qbQuestions).values({
      id: questionId,
      moduleId: input.moduleId,
      text,
      explanation: input.explanation.trim(),
      active: asFlag(input.active),
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  await db.insert(qbOptions).values(
    options.map((option, index) => ({
      id: crypto.randomUUID(),
      questionId,
      text: option.text,
      isCorrect: asFlag(option.isCorrect),
      sortOrder: index,
    })),
  );
  return { id: questionId };
}

export async function setQuestionActive(id: string, active: boolean) {
  await requireBankAdmin();
  const db = await getDb();
  await db.update(qbQuestions).set({ active: asFlag(active), updatedAt: nowIso() }).where(eq(qbQuestions.id, id));
  return { ok: true as const };
}

export async function downloadQuestionTemplate() {
  await requireBankAdmin();
  return { fileName: "iqmath-question-template.xlsx", base64: await buildQuestionTemplate() };
}

export async function previewQuestionImport(input: { moduleId: string; fileName: string; base64: string }) {
  await requireBankAdmin();
  if (!input.fileName.toLowerCase().endsWith(".xlsx")) throw new Error("Upload an .xlsx Excel file.");
  const bytes = Math.ceil((input.base64.length * 3) / 4);
  if (bytes > MAX_FILE_BYTES) throw new Error("The Excel file must be 2 MB or smaller.");
  const sourceRows = await readQuestionWorkbook(input.base64);
  if (sourceRows.length === 0) throw new Error("The Excel file has no question rows.");
  const db = await getDb();
  const existing = await db.select({ text: qbQuestions.text }).from(qbQuestions).where(eq(qbQuestions.moduleId, input.moduleId));
  const existingTexts = new Set(existing.map((row) => normalizeQuestionText(row.text)));
  const seen = new Set<string>();
  const rows = sourceRows.map((row) => validateImportRow(row, existingTexts, seen));
  const jobId = crypto.randomUUID();
  await db.insert(qbImportJobs).values({
    id: jobId,
    moduleId: input.moduleId,
    payload: JSON.stringify(sourceRows),
    createdAt: nowIso(),
  });
  return {
    jobId,
    moduleId: input.moduleId,
    rows,
    validCount: rows.filter((row) => row.status === "valid").length,
    errorCount: rows.filter((row) => row.status === "error").length,
    duplicateCount: rows.filter((row) => row.status === "duplicate").length,
  } satisfies QbImportPreview;
}

function isImportSourceRow(value: unknown): value is QbImportSourceRow {
  if (typeof value !== "object" || value === null) return false;
  return (
    "rowNumber" in value &&
    "question" in value &&
    "optionA" in value &&
    "optionB" in value &&
    "optionC" in value &&
    "optionD" in value &&
    "correctAnswer" in value &&
    "explanation" in value &&
    typeof value.rowNumber === "number" &&
    typeof value.question === "string" &&
    typeof value.optionA === "string" &&
    typeof value.optionB === "string" &&
    typeof value.optionC === "string" &&
    typeof value.optionD === "string" &&
    typeof value.correctAnswer === "string" &&
    typeof value.explanation === "string"
  );
}

export async function confirmQuestionImport(jobId: string) {
  await requireBankAdmin();
  const db = await getDb();
  const jobs = await db.select().from(qbImportJobs).where(eq(qbImportJobs.id, jobId)).limit(1);
  const job = jobs[0];
  if (!job) throw new Error("This import preview expired. Upload the file again.");
  const parsed: unknown = JSON.parse(job.payload);
  if (!Array.isArray(parsed) || !parsed.every(isImportSourceRow)) throw new Error("The import preview could not be read.");
  const existing = await db.select({ text: qbQuestions.text }).from(qbQuestions).where(eq(qbQuestions.moduleId, job.moduleId));
  const existingTexts = new Set(existing.map((row) => normalizeQuestionText(row.text)));
  const seen = new Set<string>();
  const rows = parsed.map((row) => validateImportRow(row, existingTexts, seen));
  const stamp = nowIso();
  let saved = 0;
  for (const row of rows) {
    if (row.status !== "valid") continue;
    const questionId = crypto.randomUUID();
    await db.insert(qbQuestions).values({
      id: questionId,
      moduleId: job.moduleId,
      text: row.question,
      explanation: row.explanation,
      active: 1,
      createdAt: stamp,
      updatedAt: stamp,
    });
    await db.insert(qbOptions).values(
      optionsFromImportRow(row).map((option) => ({
        id: crypto.randomUUID(),
        questionId,
        text: option.text,
        isCorrect: asFlag(option.isCorrect),
        sortOrder: option.sortOrder,
      })),
    );
    saved += 1;
  }
  await db.delete(qbImportJobs).where(eq(qbImportJobs.id, jobId));
  return { saved };
}

export async function listSections(): Promise<QbSectionRecord[]> {
  await requireBankAdmin();
  const db = await getDb();
  const sections = await db.select().from(qbSections).orderBy(asc(qbSections.displayOrder), asc(qbSections.name));
  return sections.map((section) => ({
    id: section.id,
    name: section.name,
    displayOrder: section.displayOrder,
  }));
}

export async function saveSection(input: { id?: string | undefined; name: string; displayOrder: number }) {
  await requireBankAdmin();
  const db = await getDb();
  const name = requireText(input.name, "Section name");
  const stamp = nowIso();
  if (input.id) {
    await db
      .update(qbSections)
      .set({ name, displayOrder: input.displayOrder, updatedAt: stamp })
      .where(eq(qbSections.id, input.id));
    return { id: input.id };
  }
  const id = crypto.randomUUID();
  await db.insert(qbSections).values({
    id,
    name,
    displayOrder: input.displayOrder,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return { id };
}

export async function removeSection(id: string) {
  await requireBankAdmin();
  const db = await getDb();
  const used = await db.select({ id: qbTests.id }).from(qbTests).where(eq(qbTests.sectionId, id)).limit(1);
  if (used.length > 0) throw new Error("Move or delete the tests in this section first.");
  await db.delete(qbSections).where(eq(qbSections.id, id));
  return { ok: true as const };
}

async function testRecord(testId: string): Promise<QbTestRecord> {
  const db = await getDb();
  const tests = await db.select().from(qbTests).where(eq(qbTests.id, testId)).limit(1);
  const test = tests[0];
  if (!test || !isQbTestStatus(test.status)) throw new Error("Test not found.");
  const sections = await db.select().from(qbSections).where(eq(qbSections.id, test.sectionId)).limit(1);
  const links = await db.select().from(qbTestModules).where(eq(qbTestModules.testId, testId));
  const modules = await db.select().from(qbModules);
  const questions = await db.select().from(qbQuestions);
  return {
    id: test.id,
    sectionId: test.sectionId,
    sectionName: sections[0]?.name ?? "Section",
    name: test.name,
    durationMinutes: test.durationMinutes,
    passPercent: test.passPercent,
    shuffleOptions: asBool(test.shuffleOptions),
    showAnswers: asBool(test.showAnswers),
    status: test.status,
    modules: links.map((link) => {
      const module = modules.find((entry) => entry.id === link.moduleId);
      return {
        moduleId: link.moduleId,
        moduleName: module?.name ?? "Module",
        questionCount: link.questionCount,
        activeQuestionCount: questions.filter((question) => question.moduleId === link.moduleId && question.active === 1)
          .length,
      };
    }),
  };
}

export async function listTests(): Promise<QbTestRecord[]> {
  await requireBankAdmin();
  const db = await getDb();
  const tests = await db.select({ id: qbTests.id }).from(qbTests).orderBy(desc(qbTests.updatedAt));
  const records: QbTestRecord[] = [];
  for (const test of tests) records.push(await testRecord(test.id));
  return records;
}

export async function getTest(id: string) {
  await requireBankAdmin();
  return testRecord(id);
}

export async function saveTest(input: {
  id?: string | undefined;
  sectionId: string;
  name: string;
  durationMinutes: number;
  passPercent: number;
  shuffleOptions: boolean;
  showAnswers: boolean;
  status: string;
  modules: Array<{ moduleId: string; questionCount: number }>;
}) {
  await requireBankAdmin();
  if (!isQbTestStatus(input.status)) throw new Error("Choose draft or published.");
  const name = requireText(input.name, "Test name");
  if (input.durationMinutes < 1) throw new Error("Duration must be at least 1 minute.");
  if (input.passPercent < 0 || input.passPercent > 100) throw new Error("Pass mark must be between 0 and 100.");
  if (input.modules.length === 0) throw new Error("Choose at least one module.");
  const db = await getDb();
  const questions = await db.select().from(qbQuestions);
  if (input.status === "published") {
    for (const link of input.modules) {
      const active = questions.filter((question) => question.moduleId === link.moduleId && question.active === 1).length;
      if (link.questionCount < 1) throw new Error("Each module needs at least one question.");
      if (active < link.questionCount) throw new Error("A selected module does not have enough active questions.");
    }
  }
  const stamp = nowIso();
  const testId = input.id ?? crypto.randomUUID();
  if (input.id) {
    await db
      .update(qbTests)
      .set({
        sectionId: input.sectionId,
        name,
        durationMinutes: input.durationMinutes,
        passPercent: input.passPercent,
        shuffleOptions: asFlag(input.shuffleOptions),
        showAnswers: asFlag(input.showAnswers),
        status: input.status,
        updatedAt: stamp,
      })
      .where(eq(qbTests.id, input.id));
    await db.delete(qbTestModules).where(eq(qbTestModules.testId, input.id));
  } else {
    await db.insert(qbTests).values({
      id: testId,
      sectionId: input.sectionId,
      name,
      durationMinutes: input.durationMinutes,
      passPercent: input.passPercent,
      shuffleOptions: asFlag(input.shuffleOptions),
      showAnswers: asFlag(input.showAnswers),
      status: input.status,
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  await db.insert(qbTestModules).values(
    input.modules.map((link) => ({
      id: crypto.randomUUID(),
      testId,
      moduleId: link.moduleId,
      questionCount: link.questionCount,
    })),
  );
  return { id: testId };
}

export async function exportAdminResults(filters: { sectionId?: string | undefined; testId?: string | undefined; query?: string | undefined }) {
  await requireBankAdmin();
  const rows = await listAdminAttempts(filters);
  return {
    fileName: "iqmath-question-bank-results.xlsx",
    base64: await buildResultsWorkbook(rows.filter((row) => row.status === "submitted")),
  };
}

export async function getAdminResults(filters: { sectionId?: string | undefined; testId?: string | undefined; query?: string | undefined }) {
  await requireBankAdmin();
  return listAdminAttempts(filters);
}
