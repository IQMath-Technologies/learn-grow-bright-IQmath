import { describe, expect, it } from "vitest";

import { optionsFromImportRow, validateImportRow } from "@/lib/qb-import";
import { didPass, percentageScore, shuffleItems } from "@/lib/qb-score";

describe("question bank import", () => {
  it("accepts a complete row and flags a duplicate", () => {
    const seen = new Set<string>();
    const first = validateImportRow(
      {
        rowNumber: 2,
        question: "What is 2 + 2?",
        optionA: "3",
        optionB: "4",
        optionC: "5",
        optionD: "",
        correctAnswer: "B",
        explanation: "2 + 2 = 4",
      },
      new Set(),
      seen,
    );
    const duplicate = validateImportRow(
      {
        rowNumber: 3,
        question: "What is 2 + 2?",
        optionA: "3",
        optionB: "4",
        optionC: "",
        optionD: "",
        correctAnswer: "B",
        explanation: "",
      },
      new Set(),
      seen,
    );

    expect(first.status).toBe("valid");
    expect(duplicate.status).toBe("duplicate");
    expect(optionsFromImportRow(first).filter((option) => option.isCorrect)).toHaveLength(1);
  });

  it("rejects option D without option C", () => {
    const row = validateImportRow(
      {
        rowNumber: 4,
        question: "Pick one",
        optionA: "A1",
        optionB: "B1",
        optionC: "",
        optionD: "D1",
        correctAnswer: "A",
        explanation: "",
      },
      new Set(),
      new Set(),
    );
    expect(row.status).toBe("error");
  });
});

describe("question bank scoring", () => {
  it("counts unanswered questions as wrong and rounds to 2 decimals", () => {
    expect(percentageScore(2, 3)).toBe(66.67);
    expect(didPass(66.67, 70)).toBe(false);
    expect(didPass(70, 70)).toBe(true);
  });

  it("shuffles with the provided index picker", () => {
    const shuffled = shuffleItems(["a", "b", "c"], () => 0);
    expect(shuffled).toEqual(["b", "c", "a"]);
  });
});
