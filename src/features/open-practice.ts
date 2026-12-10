import type { PracticeQuestion, Session } from "@/lib/store";

/** Legacy unfinished multiple-choice sets remain usable, without showing choices. */
export function openQuestion(q: PracticeQuestion): PracticeQuestion {
  if (q.type !== "multiple_choice") return q;
  const model = q.choices?.[q.answer];
  return model ? { ...q, type: "scenario", choices: null, answer: model } : { ...q, check_status: "flagged" };
}

export const ownScenarioPrompts = [
  "Picture the conversation picking up in the situation you described, with what matters to both of you at stake. For this role-play, your teen says, “Can I tell you how I see it?” What do you say?",
  "What matters here, including your teen’s needs, your needs, and any expectations or limits?",
  "What would you do or say next, now or when you return to this conversation?",
];

export function customQuestions(scenario: string, ids: string[]): PracticeQuestion[] {
  const text = scenario.trim().slice(0, 2000);
  if (!text || ids.length < 1 || ids.length > 5) throw new Error("Describe your situation and choose 1 to 5 conversations.");
  // Independent rehearsals of the same situation, not invented next turns from the teen.
  return ids.map((id, i) => ({
    id, type: "scenario", position: i + 1, prompt: `${text}\n\n${ownScenarioPrompts[0]}`,
    choices: null, answer: "Open-ended conversation practice; not graded.",
    key_idea_id: null, explanation: "Your own words are saved for reflection.",
    hint: null, check_status: "passed", check_notes: null,
  }));
}

export function conversationPrompt(q: PracticeQuestion, custom: boolean) {
  return custom ? q.prompt.split("\n\n").at(-1)! : "What would you say to your teen? Respond in your own words.";
}

export function responseReflection() {
  return "Take a breath and read your words back. You can revise them before moving on.";
}

/** Open conversation is reflection, not a keyword test or an invented AI grade. */
export function completeOpenPractice(session: Session, submitted: Record<string, string>): Session {
  const questions = session.practice.questions.map(openQuestion);
  const answers: Record<string, string> = { ...session.answers, ...submitted, __open_practice: "yes", __completed_at: new Date().toISOString() };
  if (!questions.length || questions.some(q => !answers[q.id]?.trim())) throw new Error("Respond to every prompt before viewing results.");
  return {
    ...session, status: "completed", answers,
    practice: { ...session.practice, questions },
    results: {
      status: "ready", started_at: null, error: null,
      summary: null, next_steps: [],
      items: questions.map(q => ({ question_id: q.id, learner_answer: answers[q.id], result: "needs_look", feedback: responseReflection(), graded_by: "app" })),
    },
  };
}
