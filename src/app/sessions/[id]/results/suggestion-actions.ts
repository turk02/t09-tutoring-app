"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getProfile, getSession, isUuid, updateSession } from "@/lib/store";
import { usesExternalAI } from "@/features/coach-config";
import { parentingSuggestions } from "@/features/parenting-coach";
import { conversationPrompt } from "@/features/open-practice";
import { situationOnly } from "@/features/conversation-setup";

export async function requestRoundSuggestions(sessionId: string, question: string, consent = false): Promise<{ text?: string; provider?: string; question?: string; error?: string }> {
  if (typeof sessionId !== "string" || !isUuid(sessionId) || typeof question !== "string" || question.length > 600) return { error: "Keep your question under 600 characters and try again." };
  const session = await getSession(sessionId);
  if (!session || session.status !== "completed") return { error: "Complete this round before asking for suggestions." };
  if (consent !== true) return { error: "Allow the AI coach to use this round and your question before asking for suggestions." };
  if (!usesExternalAI()) return { error: "AI suggestions are not configured. Your completed round is saved." };
  const focus = question.trim();
  const job = randomUUID();
  const now = Date.now();
  try {
    const claimed = await updateSession(sessionId, s => {
      if (s.status !== "completed") throw new Error("The round changed.");
      if (s.answers.__ai_suggestions && s.answers.__suggestions_question === focus) return s;
      if (s.answers.__suggestions_job && now - Number(s.answers.__suggestions_job_at) < 90000) throw new Error("Suggestions already being prepared.");
      return { ...s, answers: { ...s.answers, __suggestions_job: job, __suggestions_job_at: String(now) } };
    });
    if (claimed.answers.__ai_suggestions && claimed.answers.__suggestions_question === focus) return { text: claimed.answers.__ai_suggestions, provider: claimed.answers.__suggestions_provider, question: focus };
    const profile = await getProfile();
    const suggestions = await parentingSuggestions(profile?.learnerName ?? "", [...claimed.practice.questions].sort((a, b) => a.position - b.position).map(q => ({
      situation: claimed.answers.__custom_scenario ?? situationOnly(q.prompt),
      prompt: claimed.answers.__custom_scenario ? conversationPrompt(q, true) : situationOnly(q.prompt),
      response: q.choices?.[claimed.answers[q.id]] ?? claimed.answers[q.id] ?? "",
    })), focus);
    const saved = await updateSession(sessionId, s => {
      if (s.status !== "completed" || s.answers.__suggestions_job !== job) throw new Error("The round changed while preparing suggestions.");
      return { ...s, answers: { ...s.answers, __ai_suggestions: suggestions.text, __suggestions_provider: suggestions.provider, __suggestions_question: focus, __suggestions_job: "" } };
    });
    revalidatePath(`/sessions/${sessionId}/results`);
    return { text: saved.answers.__ai_suggestions, provider: saved.answers.__suggestions_provider, question: focus };
  } catch {
    await updateSession(sessionId, s => s.answers.__suggestions_job !== job ? s : ({ ...s, answers: { ...s.answers, __suggestions_job: "" } })).catch(() => undefined);
    return { error: "AI suggestions are temporarily unavailable or already being prepared. Your round and any saved suggestions are safe; try again shortly." };
  }
}
