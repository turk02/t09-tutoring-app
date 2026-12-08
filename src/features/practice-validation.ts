import type { PracticeQuestion } from "@/lib/store";

/** Attempt settings survive set replacement and answer submission, not old responses. */
export function carryAttemptMetadata(answers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(answers).filter(([key]) => key === "__previous_session" || key === "__no_hints"));
}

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
