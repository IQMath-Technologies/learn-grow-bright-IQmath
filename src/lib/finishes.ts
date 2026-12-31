type Finish = "sun" | "tangerine" | "pink" | "lilac" | "sky" | "mint";

/** The colour each drawing in `public/icons` is painted in, so its tile or poster can match. */
const drawingFinish: Record<string, Finish> = {
  competitions: "sun",
  hackathons: "tangerine",
  campus: "pink",
  workshops: "lilac",
  courses: "sky",
  live: "mint",
  mentorship: "tangerine",
  skills: "sun",
  coding: "sky",
  tests: "pink",
  hiring: "mint",
  interviews: "tangerine",
  articles: "sky",
  resume: "sun",
};

const strong: Record<Finish, string> = {
  sun: "bg-finish-sun",
  tangerine: "bg-finish-tangerine",
  pink: "bg-finish-pink",
  lilac: "bg-finish-lilac",
  sky: "bg-finish-sky",
  mint: "bg-finish-mint",
};

const soft: Record<Finish, string> = {
  sun: "bg-finish-sun-soft",
  tangerine: "bg-finish-tangerine-soft",
  pink: "bg-finish-pink-soft",
  lilac: "bg-finish-lilac-soft",
  sky: "bg-finish-sky-soft",
  mint: "bg-finish-mint-soft",
};

/** Background class that goes with a drawing, or quiet grey for any other picture. */
export function finishFor(image: string | undefined, strength: "strong" | "soft") {
  const name = /^\/icons\/([\w-]+)\.png$/.exec(image ?? "")?.[1];
  const finish = name ? drawingFinish[name] : undefined;
  if (!finish) return "bg-primary-soft";
  return strength === "strong" ? strong[finish] : soft[finish];
}
