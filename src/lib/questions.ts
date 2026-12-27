export interface ChoiceQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  hint: string;
  solution: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

export const skillQuestions: Record<string, ChoiceQuestion[]> = {
  percentages: [
    {
      id: "p1",
      prompt: "What is 25% of 240?",
      options: ["50", "60", "70", "80"],
      answer: 1,
      hint: "25% is one fourth.",
      solution: "240 / 4 = 60.",
      topic: "percentages",
      difficulty: "Easy",
    },
    {
      id: "p2",
      prompt: "A price rises from 400 to 460. What is the percent increase?",
      options: ["12%", "15%", "18%", "20%"],
      answer: 1,
      hint: "Increase divided by original, times 100.",
      solution: "60 / 400 × 100 = 15%.",
      topic: "percentages",
      difficulty: "Medium",
    },
    {
      id: "p3",
      prompt: "If 30% of a number is 90, the number is:",
      options: ["270", "300", "330", "360"],
      answer: 1,
      hint: "Divide 90 by 0.3.",
      solution: "90 / 0.3 = 300.",
      topic: "percentages",
      difficulty: "Easy",
    },
    {
      id: "p4",
      prompt: "What is 15% of 80?",
      options: ["10", "12", "14", "16"],
      answer: 1,
      hint: "10% of 80 is 8.",
      solution: "15% of 80 = 12.",
      topic: "percentages",
      difficulty: "Easy",
    },
    {
      id: "p5",
      prompt: "A shirt costs 800 after a 20% discount. What was the original price?",
      options: ["960", "1,000", "1,040", "1,200"],
      answer: 1,
      hint: "800 is 80% of the original price.",
      solution: "800 / 0.8 = 1,000.",
      topic: "percentages",
      difficulty: "Medium",
    },
    {
      id: "p6",
      prompt: "If 40% of students are girls and there are 18 girls, how many students are there?",
      options: ["36", "40", "45", "54"],
      answer: 2,
      hint: "18 is 40% of the total.",
      solution: "18 / 0.4 = 45.",
      topic: "percentages",
      difficulty: "Medium",
    },
    {
      id: "p7",
      prompt: "A value increases by 10% and then decreases by 10%. The net change is:",
      options: ["0%", "1% decrease", "1% increase", "2% decrease"],
      answer: 1,
      hint: "Apply the second percent to the new value.",
      solution: "1.1 × 0.9 = 0.99, so a 1% decrease.",
      topic: "percentages",
      difficulty: "Hard",
    },
    {
      id: "p8",
      prompt: "What percent of 250 is 40?",
      options: ["12%", "16%", "18%", "20%"],
      answer: 1,
      hint: "Divide 40 by 250, then multiply by 100.",
      solution: "40 / 250 × 100 = 16%.",
      topic: "percentages",
      difficulty: "Easy",
    },
  ],
  "software-engineer-track": [
    {
      id: "se1",
      prompt: "Which HTTP method is intended to read a resource without changing it?",
      options: ["POST", "GET", "PATCH", "DELETE"],
      answer: 1,
      hint: "Safe methods do not change server state.",
      solution: "GET is the read method.",
      topic: "software-engineer-track",
      difficulty: "Easy",
    },
    {
      id: "se2",
      prompt: "A stack follows which order?",
      options: ["FIFO", "LIFO", "Random", "Sorted"],
      answer: 1,
      hint: "Last in, first out.",
      solution: "A stack is LIFO.",
      topic: "software-engineer-track",
      difficulty: "Easy",
    },
    {
      id: "se3",
      prompt: "What does an index mainly speed up in a database?",
      options: ["Disk formatting", "Lookups", "Password hashing", "UI rendering"],
      answer: 1,
      hint: "Indexes help find rows faster.",
      solution: "Indexes speed up lookups.",
      topic: "software-engineer-track",
      difficulty: "Medium",
    },
    {
      id: "se4",
      prompt: "Which practice best protects a password in storage?",
      options: ["Plain text", "Reversible encoding", "A salted hash", "Base64 only"],
      answer: 2,
      hint: "Storage should not allow easy recovery of the original password.",
      solution: "Store a salted hash, not the raw password.",
      topic: "software-engineer-track",
      difficulty: "Medium",
    },
    {
      id: "se5",
      prompt: "Time complexity of binary search on a sorted array is:",
      options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
      answer: 1,
      hint: "The search range halves each step.",
      solution: "Binary search is O(log n).",
      topic: "software-engineer-track",
      difficulty: "Hard",
    },
    {
      id: "se6",
      prompt: "Git is mainly used to:",
      options: ["Design logos", "Track code changes", "Host videos", "Style pages"],
      answer: 1,
      hint: "It is a version control tool.",
      solution: "Git tracks changes in source code.",
      topic: "software-engineer-track",
      difficulty: "Easy",
    },
  ],
};

export const mockTests: Record<
  string,
  { minutes: number; questions: ChoiceQuestion[] }
> = {
  "campus-aptitude-mock": {
    minutes: 30,
    questions: skillQuestions["percentages"] ?? [],
  },
};

export const codingProblems: Record<
  string,
  {
    prompt: string;
    starter: string;
    hint: string;
    solution: string;
    samples: { input: string; output: string }[];
  }
> = {
  "two-sum-pairs": {
    prompt:
      "Read n, then n integers, then a target. Print the two 0-based indices that add to the target, separated by a space. Assume one answer.",
    starter:
      "function solve(input) {\n  const lines = input.trim().split(/\\s+/).map(Number);\n  const n = lines[0];\n  const nums = lines.slice(1, 1 + n);\n  const target = lines[1 + n];\n  // return indices as a string, e.g. '0 1'\n  return '';\n}\n",
    hint: "Store each value's index as you scan.",
    solution:
      "function solve(input) {\n  const lines = input.trim().split(/\\s+/).map(Number);\n  const n = lines[0];\n  const nums = lines.slice(1, 1 + n);\n  const target = lines[1 + n];\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return seen.get(need) + ' ' + i;\n    seen.set(nums[i], i);\n  }\n  return '';\n}\n",
    samples: [{ input: "4\n2 7 11 15\n9", output: "0 1" }],
  },
};

export const articleBodies: Record<string, { free: string; full: string }> = {
  "how-to-read-a-di-set": {
    free: "Start with the question, not the chart. Note units, then scan only the rows you need.",
    full: "Start with the question, not the chart. Note units, then scan only the rows you need. If two charts share a legend, read the legend once and keep it in view. For caselets, write a tiny table of the given facts before calculating. Recheck percentages against the original base, not the new value.",
  },
};
