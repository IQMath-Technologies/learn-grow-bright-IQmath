import ExcelJS from "exceljs";

import type { QbImportSourceRow } from "@/lib/qb-import";

const TEMPLATE_HEADERS = [
  "Question",
  "Option A",
  "Option B",
  "Option C",
  "Option D",
  "Correct Answer",
  "Explanation",
];

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function workbookBytes(buffer: ArrayBuffer | Uint8Array) {
  return buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
}

function cellText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== "object" || value === null) return "";
  if ("text" in value && typeof value.text === "string") return value.text.trim();
  if ("result" in value) return cellText(value.result);
  if ("richText" in value && Array.isArray(value.richText)) {
    return value.richText
      .map((part) => (typeof part === "object" && part !== null && "text" in part && typeof part.text === "string" ? part.text : ""))
      .join("")
      .trim();
  }
  return "";
}

function headerKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function buildQuestionTemplate() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");
  sheet.addRow(TEMPLATE_HEADERS);
  sheet.addRow([
    "What is 25% of 240?",
    "50",
    "60",
    "70",
    "80",
    "B",
    "25% is one fourth, so 240 / 4 = 60.",
  ]);
  sheet.columns = TEMPLATE_HEADERS.map(() => ({ width: 28 }));
  const buffer = await workbook.xlsx.writeBuffer();
  return bytesToBase64(workbookBytes(buffer));
}

export async function readQuestionWorkbook(base64: string): Promise<QbImportSourceRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(base64ToBytes(base64).buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("The Excel file has no worksheet.");

  const headerRow = sheet.getRow(1);
  const headers = new Map<string, number>();
  headerRow.eachCell((cell, column) => {
    headers.set(headerKey(cellText(cell.value)), column);
  });

  const required = ["question", "option a", "option b", "correct answer"];
  for (const name of required) {
    if (!headers.has(name)) throw new Error(`Missing column: ${name}. Download the template and try again.`);
  }

  const rows: QbImportSourceRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const read = (name: string) => {
      const column = headers.get(name);
      return column ? cellText(row.getCell(column).value) : "";
    };
    const source = {
      rowNumber,
      question: read("question"),
      optionA: read("option a"),
      optionB: read("option b"),
      optionC: read("option c"),
      optionD: read("option d"),
      correctAnswer: read("correct answer"),
      explanation: read("explanation"),
    };
    if (
      !source.question &&
      !source.optionA &&
      !source.optionB &&
      !source.optionC &&
      !source.optionD &&
      !source.correctAnswer &&
      !source.explanation
    ) {
      return;
    }
    rows.push(source);
  });
  return rows;
}

export async function buildResultsWorkbook(
  rows: Array<{
    testName: string;
    sectionName: string;
    candidateName: string;
    candidateEmail: string;
    score: number | null;
    total: number;
    percentage: number | null;
    passed: boolean | null;
    submittedAt: string | null;
  }>,
) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Results");
  sheet.addRow([
    "Test",
    "Section",
    "Candidate",
    "Email",
    "Score",
    "Total",
    "Percentage",
    "Result",
    "Submitted at",
  ]);
  for (const row of rows) {
    sheet.addRow([
      row.testName,
      row.sectionName,
      row.candidateName,
      row.candidateEmail,
      row.score ?? "",
      row.total,
      row.percentage ?? "",
      row.passed == null ? "" : row.passed ? "Pass" : "Fail",
      row.submittedAt ?? "",
    ]);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return bytesToBase64(workbookBytes(buffer));
}
