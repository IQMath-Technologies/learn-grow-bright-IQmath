import type { QbImportPreviewRow } from "@/lib/qb-types";

export interface QbImportSourceRow {
  rowNumber: number;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  explanation: string;
}

export function normalizeQuestionText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function filled(value: string) {
  return value.trim().length > 0;
}

export function validateImportRow(row: QbImportSourceRow, existingTexts: Set<string>, seenInFile: Set<string>): QbImportPreviewRow {
  const question = row.question.trim();
  const optionA = row.optionA.trim();
  const optionB = row.optionB.trim();
  const optionC = row.optionC.trim();
  const optionD = row.optionD.trim();
  const correctAnswer = row.correctAnswer.trim().toUpperCase();
  const explanation = row.explanation.trim();
  const reasons: string[] = [];

  if (!question) reasons.push("Question is required.");
  if (!optionA) reasons.push("Option A is required.");
  if (!optionB) reasons.push("Option B is required.");
  if (optionD && !optionC) reasons.push("Option D is allowed only if Option C is filled.");
  if (!correctAnswer) {
    reasons.push("Correct Answer is required.");
  } else if (correctAnswer !== "A" && correctAnswer !== "B" && correctAnswer !== "C" && correctAnswer !== "D") {
    reasons.push("Correct Answer must be A, B, C or D.");
  } else if (correctAnswer === "C" && !optionC) {
    reasons.push("Correct Answer C needs Option C.");
  } else if (correctAnswer === "D" && !optionD) {
    reasons.push("Correct Answer D needs Option D.");
  }

  const preview: QbImportPreviewRow = {
    rowNumber: row.rowNumber,
    question,
    optionA,
    optionB,
    optionC,
    optionD,
    correctAnswer,
    explanation,
    status: "valid",
    reason: "",
  };

  if (reasons.length > 0) {
    preview.status = "error";
    preview.reason = reasons.join(" ");
    return preview;
  }

  const key = normalizeQuestionText(question);
  if (existingTexts.has(key) || seenInFile.has(key)) {
    preview.status = "duplicate";
    preview.reason = "This question already exists in the module or file.";
    return preview;
  }
  seenInFile.add(key);
  return preview;
}

export function optionsFromImportRow(row: QbImportPreviewRow) {
  const letters = [
    { letter: "A", text: row.optionA },
    { letter: "B", text: row.optionB },
    { letter: "C", text: row.optionC },
    { letter: "D", text: row.optionD },
  ].filter((entry) => filled(entry.text));
  return letters.map((entry, index) => ({
    text: entry.text,
    isCorrect: entry.letter === row.correctAnswer,
    sortOrder: index,
  }));
}
