import type { PracticeQuestion } from "@/lib/store";

/** Attempt settings survive set replacement and answer submission, not old responses. */
export function carryAttemptMetadata(answers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(answers).filter(([key]) => ["__previous_session", "__no_hints", "__focus", "__framework_revision", "__ai_consent", "__conversation_count"].includes(key)));
}

export function practiceSetId(questions: Pick<PracticeQuestion, "id">[]): string {
  return questions.map(q => q.id).join(",");
}
export function matchesPracticeSet(questions: Pick<PracticeQuestion, "id">[], submitted: FormDataEntryValue | null): boolean {
  return typeof submitted === "string" && submitted === practiceSetId(questions);
}

export function isUsableScenario(question: PracticeQuestion): boolean {
  return question.check_status === "passed" && ["scenario", "short_answer"].includes(question.type) &&
    !!question.prompt.trim() && !!question.answer.trim() && !question.choices;
}
