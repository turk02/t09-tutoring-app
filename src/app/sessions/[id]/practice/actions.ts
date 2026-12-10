"use server";
import { randomUUID, randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { getSession, isUuid, updateSession, type PracticeQuestion } from "@/lib/store";
import { frameworkQuestion } from "@/features/framework";
import { getLiveFramework } from "@/features/live-framework";
import { carryAttemptMetadata, isUsableScenario, matchesPracticeSet } from "@/features/practice-validation";
import { completeOpenPractice, customQuestions, openQuestion } from "@/features/open-practice";
import { conversationCount } from "@/features/conversation-setup";
import { generateRoundReflection } from "../results/reflection-actions";
import { usesExternalAI } from "@/features/coach-config";

export async function chooseFrameworkPractice(sessionId: string, focus: string, setupOnly = false): Promise<PracticeQuestion[]> {
  if (!isUuid(sessionId)) throw new Error("Please start a session first.");
  const session = await getSession(sessionId);
  if (!session || session.material.status !== "ready") throw new Error("Your material is not ready.");
  if (session.status === "completed") throw new Error("This completed attempt is saved. Start a new set from Results.");
  const { snapshot } = await getLiveFramework();
  if (!snapshot) throw new Error("Framework guidance is temporarily unavailable.");
  const strategies = snapshot.strategies;
  if (focus !== "random" && !strategies.some(s => s.id === focus)) focus = strategies[0].id;
  const selected = strategies.find(s => s.id === focus);
  if (focus !== "random" && !selected) throw new Error("Choose a strategy from the guide.");
  const pool = strategies.filter(s => s.id !== selected?.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const set = (selected ? [selected, ...pool] : pool).slice(0, 5);
  const situationRotation = randomInt(set.length);
  const questions = set.map((s, i): PracticeQuestion => ({
    ...frameworkQuestion(s, (i + situationRotation) % set.length), position: i + 1, id: randomUUID(), check_status: "passed", check_notes: null,
    key_idea_id: session.material.key_ideas.find(k => k.title === s.domain)?.id ?? null,
  }));
  await updateSession(sessionId, s => {
    const hasResponses = s.practice.questions.some(q => !!s.answers[q.id]?.trim());
    if (s.status === "completed" || (setupOnly && (s.answers.__practice_started === "yes" || hasResponses))) throw new Error("This practice has started. Reload to resume your saved work.");
    return {
      ...s, status: "in_progress", practice: { status: "ready", started_at: null, error: null, questions },
      answers: { ...carryAttemptMetadata(s.answers), __focus: selected?.id ?? strategies[0].id, __framework_revision: snapshot.revision, __open_practice: "yes" }, results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] },
    };
  });
  return questions;
}

export async function startFrameworkPractice(sessionId: string, form: FormData): Promise<void> {
  const session = await getSession(sessionId);
  if (!session) redirect("/sessions/new");
  if (session.status === "completed") redirect(`/sessions/${sessionId}/results`);
  const focus = String(form.get("focus") ?? "validate");
  const changingFocus = focus !== (session.answers.__focus ?? "validate");
  const hasSavedResponses = !!session.answers.__custom_scenario || session.practice.questions.some(q => !!session.answers[q.id]?.trim());
  if (session.answers.__practice_started === "yes" || hasSavedResponses) redirect(`/sessions/${sessionId}/practice`);
  if (session.practice.status !== "ready" || changingFocus) await chooseFrameworkPractice(sessionId, focus, true);
  redirect(`/sessions/${sessionId}/practice`);
}

export async function beginOpenPractice(sessionId: string, choice?: string, consent = false, count = 3) {
  count = conversationCount(count);
  const session = await getSession(sessionId);
  if (choice === "random" || session?.answers.__custom_scenario || (session?.practice.questions.length ?? 0) < count) {
    await chooseFrameworkPractice(sessionId, choice === "random" ? "random" : session?.answers.__focus ?? "validate", session?.practice.questions.every(isUsableScenario) ?? true);
  }
  const saved = await updateSession(sessionId, s => {
    if (s.status === "completed" || s.practice.status !== "ready") throw new Error("Start a new practice first.");
    if (s.answers.__practice_started === "yes" || s.practice.questions.some(q => s.answers[q.id]?.trim())) throw new Error("This round already started. Reload to resume it.");
    return { ...s, practice: { ...s.practice, questions: s.practice.questions.slice(0, count).map(openQuestion) }, answers: { ...s.answers, __conversation_count: String(count), __ai_consent: consent === true ? "yes" : "no", __open_practice: "yes", __practice_started: "yes" } };
  });
  return { questions: saved.practice.questions, answers: saved.answers };
}

export async function chooseOwnScenario(sessionId: string, text: string, consent = false, count = 3) {
  count = conversationCount(count);
  const questions = customQuestions(String(text), Array.from({ length: count }, () => randomUUID()));
  const saved = await updateSession(sessionId, s => {
    if (s.status === "completed" || s.material.status !== "ready" || s.answers.__practice_started === "yes") throw new Error("Start a new practice first.");
    return { ...s, practice: { status: "ready", started_at: null, error: null, questions },
      answers: { ...carryAttemptMetadata(s.answers), __conversation_count: String(count), __ai_consent: consent === true ? "yes" : "no", __custom_scenario: String(text).trim().slice(0, 2000), __open_practice: "yes", __practice_started: "yes" },
      results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] } };
  });
  return { questions, answers: saved.answers };
}

/** Restart only this unfinished round; stale tabs and completed rounds are immutable. */
export async function restartOpenPractice(sessionId: string, set: string) {
  const saved = await updateSession(sessionId, s => {
    if (s.status === "completed" || !matchesPracticeSet(s.practice.questions, set)) throw new Error("This round changed. Reload before restarting.");
    return { ...s, practice: { ...s.practice, questions: s.practice.questions.map(q => ({ ...q, id: randomUUID() })) },
      answers: { ...carryAttemptMetadata(s.answers), ...(s.answers.__custom_scenario ? { __custom_scenario: s.answers.__custom_scenario } : {}), __open_practice: "yes" },
      results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] } };
  });
  return { questions: saved.practice.questions, answers: saved.answers };
}

export async function setRoundConsent(sessionId: string, set: string, allowed: boolean) {
  await updateSession(sessionId, s => {
    if (s.status === "completed" || !matchesPracticeSet(s.practice.questions, set)) throw new Error("This round changed. Reload before continuing.");
    return { ...s, answers: { ...s.answers, __ai_consent: allowed === true ? "yes" : "no" } };
  });
}

export async function saveOpenResponse(sessionId: string, set: string, questionId: string, text: string, reviewed: boolean, mode: "voice" | "text") {
  if (mode !== "voice" && mode !== "text") throw new Error("Choose voice or text.");
  await updateSession(sessionId, s => {
    if (s.status === "completed" || !matchesPracticeSet(s.practice.questions, set) || !s.practice.questions.some(q => q.id === questionId)) throw new Error("This practice changed. Reload before saving.");
    const answers = { ...s.answers };
    if (!reviewed || answers[questionId] !== String(text).trim().slice(0, 4000)) delete answers[`__feedback_${questionId}`];
    return { ...s, answers: { ...answers, [questionId]: String(text).trim().slice(0, 4000),
      [`__practiced_${questionId}`]: reviewed ? "yes" : "no", __open_mode: mode, __practice_started: "yes", __open_practice: "yes" } };
  });
}

/** Preserve the kit fields while saving the parent's own words, without fake grades. */
export async function submitAnswers(sessionId: string, form: FormData): Promise<void> {
  if (!isUuid(sessionId)) redirect("/");
  const session = await getSession(sessionId);
  if (!session || session.practice.status !== "ready") redirect("/");
  if (session.status === "completed") redirect(`/sessions/${sessionId}/results`);
  if (!matchesPracticeSet(session.practice.questions, form.get("practice_set"))) {
    redirect(`/sessions/${sessionId}/practice?changed=1${form.get("practice_hints") === "off" ? "&hints=off" : ""}`);
  }
  const answers: Record<string, string> = {};
  for (const q of session.practice.questions) {
    const answer = String(form.get(`q_${q.id}`) ?? "").trim().slice(0, 4000);
    answers[q.id] = answer;
  }
  if (Object.values(answers).some(answer => !answer)) redirect(`/sessions/${sessionId}/practice?incomplete=1`);
  const completed = await updateSession(sessionId, s => {
    if (s.status === "completed") return s;
    if (!matchesPracticeSet(s.practice.questions, form.get("practice_set"))) throw new Error("This practice set changed. Reload before submitting.");
    return completeOpenPractice(s, answers);
  });
  if (usesExternalAI() && form.get("current_ai_consent") === "yes" && completed.answers.__ai_consent === "yes") await generateRoundReflection(sessionId, true);
  redirect(`/sessions/${sessionId}/results`);
}
