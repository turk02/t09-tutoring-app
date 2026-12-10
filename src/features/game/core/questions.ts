// LOCKED (core). Server-safe helpers: turn practice questions into game
// questions with the answers stripped out.
import { mission } from "@mission";
import type { PracticeQuestion } from "@/lib/store";
import type { GameQuestion } from "./contract";

export function toGameQuestions(questions: PracticeQuestion[]): GameQuestion[] {
  return questions
    .filter((q) => q.type === "multiple_choice" && q.choices)
    .map((q) => ({
      id: q.id,
      number: q.position,
      prompt: q.prompt,
      choices: Object.entries(q.choices ?? {}).map(([key, label], index) => ({ key, label, index })),
    }));
}

/** Why the game can't run on these questions, or null. */
export function gameProblem(questions: PracticeQuestion[]): string | null {
  const types = mission.practice.questionTypes.filter((t) => t !== "multiple_choice");
  if (types.length) {
    return `Game mode needs multiple-choice questions only, but mission.practice.questionTypes includes ${types.join(", ")}. Set it to ["multiple_choice"].`;
  }
  const other = questions.filter((q) => q.type !== "multiple_choice");
  if (other.length) {
    return `Game mode needs multiple-choice questions only, but this set has ${other.map((q) => q.type).join(", ")}. Set mission.practice.questionTypes to ["multiple_choice"].`;
  }
  return questions.length ? null : "There are no questions to play.";
}
