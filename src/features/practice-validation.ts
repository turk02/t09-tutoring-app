import type { PracticeQuestion } from "@/lib/store";

export function practiceSetId(questions: Pick<PracticeQuestion, "id">[]): string {
  return questions.map(q => q.id).join(",");
}
export function matchesPracticeSet(questions: Pick<PracticeQuestion, "id">[], submitted: FormDataEntryValue | null): boolean {
  return typeof submitted === "string" && submitted === practiceSetId(questions);
}
