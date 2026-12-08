"use server";
import { randomUUID, randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { getSession, isUuid, updateSession, type PracticeQuestion } from "@/lib/store";
import { frameworkQuestion, strategies } from "@/features/framework";
import { matchesPracticeSet } from "@/features/practice-validation";

function carryHistory(answers: Record<string, string>): Record<string, string> {
  return answers.__previous_session ? { __previous_session: answers.__previous_session } : {};
}

export async function chooseFrameworkPractice(sessionId: string, focus: string): Promise<PracticeQuestion[]> {
  if (!isUuid(sessionId)) throw new Error("Please start a session first.");
  const session = await getSession(sessionId);
  if (!session || session.material.status !== "ready") throw new Error("Your material is not ready.");
  if (session.status === "completed") throw new Error("This completed attempt is saved. Start a new set from Results.");
  const selected = strategies.find(s => s.id === focus);
  if (focus !== "random" && !selected) throw new Error("Choose a strategy from the guide.");
  const pool = strategies.filter(s => s.id !== selected?.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const set = (selected ? [selected, ...pool] : pool).slice(0, 5);
  const questions = set.map((s, i): PracticeQuestion => ({
    ...frameworkQuestion(s, i), id: randomUUID(), check_status: "passed", check_notes: null,
    key_idea_id: session.material.key_ideas.find(k => k.title === s.domain)?.id ?? null,
  }));
  await updateSession(sessionId, s => ({
    ...s, status: "in_progress", practice: { status: "ready", started_at: null, error: null, questions },
    answers: carryHistory(s.answers), results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] },
  }));
  return questions;
}

/** Keep kit answer fields; only recorded responses determine the score. */
export async function submitAnswers(sessionId: string, form: FormData): Promise<void> {
  if (!isUuid(sessionId)) redirect("/");
  const session = await getSession(sessionId);
  if (!session || session.practice.status !== "ready") redirect("/");
  if (session.status === "completed") redirect(`/sessions/${sessionId}/results`);
  if (!matchesPracticeSet(session.practice.questions, form.get("practice_set"))) {
    redirect(`/sessions/${sessionId}/practice?changed=1${form.get("practice_hints") === "off" ? "&hints=off" : ""}`);
  }
  const answers = carryHistory(session.answers);
  for (const q of session.practice.questions) {
    const answer = String(form.get(`q_${q.id}`) ?? "").trim().slice(0, 4000);
    answers[q.id] = q.type === "multiple_choice" && !q.choices?.[answer] ? "" : answer;
    const first = String(form.get(`first_${q.id}`) ?? "").slice(0, 4000);
    if (first) answers[`__first_${q.id}`] = first;
    if (form.get(`hint_${q.id}`) === "yes") answers[`__hint_${q.id}`] = "yes";
  }
  await updateSession(sessionId, s => ({
    ...s, answers,
    results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] },
  }));
  redirect(`/sessions/${sessionId}/results`);
}
