import type { PracticeQuestion } from "@/lib/store";

export function practiceSetId(questions: Pick<PracticeQuestion, "id">[]): string {
  return questions.map(q => q.id).join(",");
}
export function matchesPracticeSet(questions: Pick<PracticeQuestion, "id">[], submitted: FormDataEntryValue | null): boolean {
  return typeof submitted === "string" && submitted === practiceSetId(questions);
}

export function isUsableScenario(question: PracticeQuestion): boolean {
  return question.check_status === "passed" && question.type === "multiple_choice" &&
    !!question.choices && Object.keys(question.choices).length >= 2 && !!question.choices[question.answer];
}
