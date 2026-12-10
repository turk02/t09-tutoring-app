import type { PracticeQuestion, Session } from "@/lib/store";
import { strategyForQuestion } from "./framework";

/** Legacy unfinished multiple-choice sets remain usable, without showing choices. */
export function openQuestion(q: PracticeQuestion): PracticeQuestion {
  if (q.type !== "multiple_choice") return q;
  const model = q.choices?.[q.answer];
  return model ? { ...q, type: "scenario", choices: null, answer: model } : { ...q, check_status: "flagged" };
}

export const ownScenarioPrompts = [
  "Start by connecting. What would you say to your teen in your own words?",
  "How would you share a value, virtue, or life skill while making room for your teen’s perspective?",
  "How would you invite your teen to agree on a realistic next step together?",
];

export function customQuestions(scenario: string, ids: string[]): PracticeQuestion[] {
  const text = scenario.trim().slice(0, 2000);
  if (!text || ids.length !== ownScenarioPrompts.length) throw new Error("Describe your situation first.");
  return ownScenarioPrompts.map((prompt, i) => ({
    id: ids[i], type: "scenario", position: i + 1, prompt: `${text}\n\n${prompt}`,
    choices: null, answer: "Listen with curiosity, acknowledge feelings, and collaborate on a next step.",
    key_idea_id: null, explanation: "Notice your tone, leave room for your teen’s perspective, and connect the next step to what matters to both of you.",
    hint: null, check_status: "passed", check_notes: null,
  }));
}

export function conversationPrompt(q: PracticeQuestion, custom: boolean) {
  return custom ? q.prompt.split("\n\n").at(-1)! : "What would you say to your teen? Respond in your own words.";
}

export function responseReflection(q: PracticeQuestion) {
  const strategy = strategyForQuestion(q);
  return strategy
    ? `Consider ${strategy.title.toLowerCase()}: ${strategy.what} Where do you hear that in your response, and what would you change?`
    : "Read your words back. Do they acknowledge your teen’s perspective, express what matters to you, and invite a next step together?";
}

/** Open conversation is reflection, not a keyword test or an invented AI grade. */
export function completeOpenPractice(session: Session, submitted: Record<string, string>): Session {
  const questions = session.practice.questions.map(openQuestion);
  const answers: Record<string, string> = { ...session.answers, ...submitted, __open_practice: "yes" };
  if (!questions.length || questions.some(q => !answers[q.id]?.trim())) throw new Error("Respond to every prompt before viewing results.");
  return {
    ...session, status: "completed", answers,
    practice: { ...session.practice, questions },
    results: {
      status: "ready", started_at: null, error: null,
      summary: "You practiced putting a connection-first conversation into your own words.",
      next_steps: ["Listen for the feeling underneath the words.", "Share the value or skill without a lecture.", "Agree on one manageable next step together."],
      items: questions.map(q => ({ question_id: q.id, learner_answer: answers[q.id], result: "needs_look", feedback: responseReflection(q), graded_by: "app" })),
    },
  };
}
