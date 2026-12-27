import { hiringRound } from "@/lib/hiring-data";
import { skillQuestions, type ChoiceQuestion } from "@/lib/questions";

function take(questions: ChoiceQuestion[], count: number) {
  return questions.slice(0, count);
}

const problemSolvingQuestions: ChoiceQuestion[] = [
  {
    id: "cm1",
    prompt: "Which structure uses FIFO order?",
    options: ["Stack", "Queue", "Tree", "Graph"],
    answer: 1,
    hint: "First in, first out.",
    solution: "A queue is FIFO.",
    topic: "coding",
    difficulty: "Easy",
  },
  {
    id: "cm2",
    prompt: "Binary search needs the input to be:",
    options: ["Hashed", "Sorted", "Unique", "Positive"],
    answer: 1,
    hint: "It halves a range.",
    solution: "Binary search requires sorted input.",
    topic: "coding",
    difficulty: "Easy",
  },
  {
    id: "cm3",
    prompt: "Average time to access an array index is:",
    options: ["O(n)", "O(log n)", "O(1)", "O(n log n)"],
    answer: 2,
    hint: "Index access is direct.",
    solution: "Array index access is constant time.",
    topic: "coding",
    difficulty: "Easy",
  },
  {
    id: "cm4",
    prompt: "Which keyword declares a constant in modern JavaScript?",
    options: ["var", "let", "const", "static"],
    answer: 2,
    hint: "The name cannot be reassigned.",
    solution: "const declares a constant binding.",
    topic: "coding",
    difficulty: "Easy",
  },
  {
    id: "cm5",
    prompt: "A hash map lookup is typically:",
    options: ["O(n)", "O(log n)", "O(1) average", "O(n²)"],
    answer: 2,
    hint: "Keys map directly to buckets.",
    solution: "Average hash map lookup is constant time.",
    topic: "coding",
    difficulty: "Medium",
  },
  {
    id: "cm6",
    prompt: "Which structure is best for undo history?",
    options: ["Queue", "Stack", "Heap", "Graph"],
    answer: 1,
    hint: "The last action is undone first.",
    solution: "Undo uses a stack.",
    topic: "coding",
    difficulty: "Medium",
  },
  {
    id: "cm7",
    prompt: "Worst-case time of scanning an unsorted array of n items is:",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    answer: 2,
    hint: "You may need to inspect every item.",
    solution: "A full scan is O(n).",
    topic: "coding",
    difficulty: "Hard",
  },
  {
    id: "cm8",
    prompt: "SQL SELECT is used to:",
    options: ["Delete a table", "Read rows", "Create a user", "Restart a server"],
    answer: 1,
    hint: "SELECT reads data.",
    solution: "SELECT retrieves rows.",
    topic: "coding",
    difficulty: "Easy",
  },
];

export function hiringRoundQuestions(trackSlug: string, roundId: string): ChoiceQuestion[] {
  const round = hiringRound(trackSlug, roundId);
  if (!round || round.kind !== "test") return [];

  if (roundId === "aptitude") return take(skillQuestions["percentages"] ?? [], round.questions);

  if (trackSlug === "software-engineer-track") {
    if (roundId === "technical-mcq") return skillQuestions["software-engineer-track"] ?? [];
    if (roundId === "problem-solving") return take(problemSolvingQuestions, round.questions);
  }

  return [];
}

export function hiringRoundMinutes(trackSlug: string, roundId: string) {
  return hiringRound(trackSlug, roundId)?.minutes ?? 15;
}
