export type QbTestStatus = "draft" | "published";
export type QbAttemptStatus = "in_progress" | "submitted";
export type QbImportRowStatus = "valid" | "error" | "duplicate";

export interface QbModuleRecord {
  id: string;
  name: string;
  description: string;
  archived: boolean;
  questionCount: number;
  activeQuestionCount: number;
}

export interface QbOptionRecord {
  id: string;
  text: string;
  isCorrect: boolean;
  sortOrder: number;
}

export interface QbQuestionRecord {
  id: string;
  moduleId: string;
  text: string;
  explanation: string;
  active: boolean;
  options: QbOptionRecord[];
}

export interface QbSectionRecord {
  id: string;
  name: string;
  displayOrder: number;
}

export interface QbTestModuleRecord {
  moduleId: string;
  moduleName: string;
  questionCount: number;
  activeQuestionCount: number;
}

export interface QbTestRecord {
  id: string;
  sectionId: string;
  sectionName: string;
  name: string;
  durationMinutes: number;
  passPercent: number;
  shuffleOptions: boolean;
  showAnswers: boolean;
  status: QbTestStatus;
  modules: QbTestModuleRecord[];
}

export interface QbPublishedTest {
  id: string;
  name: string;
  sectionId: string;
  sectionName: string;
  durationMinutes: number;
  passPercent: number;
  questionCount: number;
}

export interface QbImportPreviewRow {
  rowNumber: number;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  explanation: string;
  status: QbImportRowStatus;
  reason: string;
}

export interface QbImportPreview {
  jobId: string;
  moduleId: string;
  rows: QbImportPreviewRow[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
}

export interface QbPlayerOption {
  id: string;
  text: string;
}

export interface QbPlayerQuestion {
  id: string;
  prompt: string;
  options: QbPlayerOption[];
  selectedOptionId: string | null;
}

export interface QbAttemptPlayer {
  attemptId: string;
  testId: string;
  testName: string;
  durationMinutes: number;
  startedAt: string;
  endsAt: string;
  questions: QbPlayerQuestion[];
}

export interface QbReviewOption {
  id: string;
  text: string;
  isCorrect: boolean;
  selected: boolean;
}

export interface QbReviewQuestion {
  id: string;
  prompt: string;
  explanation: string;
  options: QbReviewOption[];
  unanswered: boolean;
  correct: boolean;
}

export interface QbAttemptResult {
  attemptId: string;
  testId: string;
  testName: string;
  sectionName: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  passPercent: number;
  showAnswers: boolean;
  submittedAt: string;
  questions: QbReviewQuestion[];
}

export interface QbAttemptSummary {
  id: string;
  testId: string;
  testName: string;
  sectionName: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  total: number;
  percentage: number | null;
  passed: boolean | null;
  status: QbAttemptStatus;
}

export interface QbDashboardCounts {
  modules: number;
  questions: number;
  tests: number;
  attempts: number;
}

export function isQbTestStatus(value: unknown): value is QbTestStatus {
  return value === "draft" || value === "published";
}

export function isQbAttemptStatus(value: unknown): value is QbAttemptStatus {
  return value === "in_progress" || value === "submitted";
}

export function practiceKindForSection(sectionName: string): "skill" | "hiring" | "test" {
  const name = sectionName.trim().toLowerCase();
  if (name.includes("hiring")) return "hiring";
  if (name.includes("skill")) return "skill";
  return "test";
}
