import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const idSchema = z.object({ id: z.string().min(1) });
const candidateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().min(1),
});

export const getQuestionBankCountsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getQuestionBankCounts } = await import("@/server/qb-admin");
  return getQuestionBankCounts();
});

export const listQbModulesFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listModules } = await import("@/server/qb-admin");
  return listModules();
});

export const saveQbModuleFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(1), description: z.string() }))
  .handler(async ({ data }) => {
    const { saveModule } = await import("@/server/qb-admin");
    return saveModule(data);
  });

export const removeQbModuleFn = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }) => {
    const { removeModule } = await import("@/server/qb-admin");
    return removeModule(data.id);
  });

export const listQbQuestionsFn = createServerFn({ method: "POST" })
  .validator(z.object({ moduleId: z.string().min(1), query: z.string() }))
  .handler(async ({ data }) => {
    const { listModuleQuestions } = await import("@/server/qb-admin");
    return listModuleQuestions(data.moduleId, data.query);
  });

export const saveQbQuestionFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().optional(),
      moduleId: z.string().min(1),
      text: z.string().min(1),
      explanation: z.string(),
      active: z.boolean(),
      options: z.array(z.object({ text: z.string(), isCorrect: z.boolean() })).min(2),
    }),
  )
  .handler(async ({ data }) => {
    const { saveQuestion } = await import("@/server/qb-admin");
    return saveQuestion(data);
  });

export const setQbQuestionActiveFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1), active: z.boolean() }))
  .handler(async ({ data }) => {
    const { setQuestionActive } = await import("@/server/qb-admin");
    return setQuestionActive(data.id, data.active);
  });

export const downloadQbTemplateFn = createServerFn({ method: "GET" }).handler(async () => {
  const { downloadQuestionTemplate } = await import("@/server/qb-admin");
  return downloadQuestionTemplate();
});

export const previewQbImportFn = createServerFn({ method: "POST" })
  .validator(z.object({ moduleId: z.string().min(1), fileName: z.string().min(1), base64: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { previewQuestionImport } = await import("@/server/qb-admin");
    return previewQuestionImport(data);
  });

export const confirmQbImportFn = createServerFn({ method: "POST" })
  .validator(z.object({ jobId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { confirmQuestionImport } = await import("@/server/qb-admin");
    return confirmQuestionImport(data.jobId);
  });

export const listQbSectionsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listSections } = await import("@/server/qb-admin");
  return listSections();
});

export const saveQbSectionFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(1), displayOrder: z.number() }))
  .handler(async ({ data }) => {
    const { saveSection } = await import("@/server/qb-admin");
    return saveSection(data);
  });

export const removeQbSectionFn = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }) => {
    const { removeSection } = await import("@/server/qb-admin");
    return removeSection(data.id);
  });

export const listQbTestsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listTests } = await import("@/server/qb-admin");
  return listTests();
});

export const getQbTestFn = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }) => {
    const { getTest } = await import("@/server/qb-admin");
    return getTest(data.id);
  });

export const saveQbTestFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().optional(),
      sectionId: z.string().min(1),
      name: z.string().min(1),
      durationMinutes: z.number(),
      passPercent: z.number(),
      shuffleOptions: z.boolean(),
      showAnswers: z.boolean(),
      status: z.string().min(1),
      modules: z.array(z.object({ moduleId: z.string().min(1), questionCount: z.number() })).min(1),
    }),
  )
  .handler(async ({ data }) => {
    const { saveTest } = await import("@/server/qb-admin");
    return saveTest(data);
  });

export const listQbAdminResultsFn = createServerFn({ method: "POST" })
  .validator(z.object({ sectionId: z.string().optional(), testId: z.string().optional(), query: z.string().optional() }))
  .handler(async ({ data }) => {
    const { getAdminResults } = await import("@/server/qb-admin");
    return getAdminResults(data);
  });

export const exportQbAdminResultsFn = createServerFn({ method: "POST" })
  .validator(z.object({ sectionId: z.string().optional(), testId: z.string().optional(), query: z.string().optional() }))
  .handler(async ({ data }) => {
    const { exportAdminResults } = await import("@/server/qb-admin");
    return exportAdminResults(data);
  });

export const listPublishedQbTestsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listPublishedTests } = await import("@/server/qb-candidate");
  return listPublishedTests();
});

/** Whose attempt this is comes from the login, not from the id the page sends. */
async function signedInCandidate() {
  const { requireViewer } = await import("@/server/platform/viewer");
  const viewer = await requireViewer();
  return { id: viewer.id, name: viewer.name, email: viewer.email };
}

export const startQbAttemptFn = createServerFn({ method: "POST" })
  .validator(z.object({ testId: z.string().min(1), candidate: candidateSchema }))
  .handler(async ({ data }) => {
    const { startAttempt } = await import("@/server/qb-candidate");
    return startAttempt(data.testId, await signedInCandidate());
  });

export const getQbAttemptPlayerFn = createServerFn({ method: "POST" })
  .validator(z.object({ attemptId: z.string().min(1), candidate: candidateSchema }))
  .handler(async ({ data }) => {
    const { getAttemptPlayer } = await import("@/server/qb-candidate");
    return getAttemptPlayer(data.attemptId, await signedInCandidate());
  });

export const saveQbAttemptAnswerFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      attemptId: z.string().min(1),
      attemptQuestionId: z.string().min(1),
      selectedOptionId: z.string().nullable(),
      candidate: candidateSchema,
    }),
  )
  .handler(async ({ data }) => {
    const { saveAttemptAnswer } = await import("@/server/qb-candidate");
    return saveAttemptAnswer(data.attemptId, data.attemptQuestionId, data.selectedOptionId, await signedInCandidate());
  });

export const submitQbAttemptFn = createServerFn({ method: "POST" })
  .validator(z.object({ attemptId: z.string().min(1), candidate: candidateSchema }))
  .handler(async ({ data }) => {
    const { submitAttempt } = await import("@/server/qb-candidate");
    return submitAttempt(data.attemptId, await signedInCandidate());
  });

export const getQbAttemptResultFn = createServerFn({ method: "POST" })
  .validator(z.object({ attemptId: z.string().min(1), candidate: candidateSchema }))
  .handler(async ({ data }) => {
    const { getAttemptResult } = await import("@/server/qb-candidate");
    return getAttemptResult(data.attemptId, await signedInCandidate());
  });

export const listOwnQbAttemptsFn = createServerFn({ method: "POST" })
  .validator(candidateSchema)
  .handler(async () => {
    const { listOwnAttempts } = await import("@/server/qb-candidate");
    return listOwnAttempts(await signedInCandidate());
  });
