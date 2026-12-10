"use server";
import { getProfile, getSession, updateSession } from "@/lib/store";
import { getLiveFramework } from "@/features/live-framework";
import { evaluateParentResponse } from "@/features/framework-coach";
import { coachingProvider, usesExternalAI } from "@/features/coach-config";
import { matchesPracticeSet } from "@/features/practice-validation";
import { situationOnly } from "@/features/conversation-setup";
import type { ResponseFeedback } from "@/features/response-feedback";
import { saveOpenResponse } from "./actions";

export async function reviewOpenResponse(sessionId: string, set: string, questionId: string, text: string, mode: "voice" | "text", consent = false): Promise<{ feedback?: ResponseFeedback; error?: string }> {
  const response = String(text).trim().slice(0, 4000);
  if (!response) throw new Error("Respond in your own words first.");
  await saveOpenResponse(sessionId, set, questionId, response, true, mode);
  const session = await getSession(sessionId);
  const q = session?.practice.questions.find(q => q.id === questionId);
  if (!session || !q || session.status === "completed" || !matchesPracticeSet(session.practice.questions, set) || session.answers[questionId] !== response) throw new Error("This round changed. Reload to continue.");
  if (!usesExternalAI()) return { error: "AI evaluation is not configured. Your response is saved; this is not an AI evaluation. You can continue without feedback." };
  if (consent !== true || session.answers.__ai_consent !== "yes") return { error: "Your response is saved. Allow the AI coach above, then request feedback, or continue without it." };
  try {
    const [{ snapshot, stale }, profile] = await Promise.all([getLiveFramework(), getProfile()]);
    if (!snapshot) return { error: "Framework guidance is temporarily unavailable. Your response is saved; you can continue or retry later." };
    const feedback: ResponseFeedback = { ...await evaluateParentResponse(snapshot, {
      situation: session.answers.__custom_scenario ?? situationOnly(q.prompt), prompt: situationOnly(q.prompt),
      name: profile?.learnerName ?? "", responses: [response], focus: session.answers.__focus,
    }), stale };
    await updateSession(sessionId, s => {
      if (s.status === "completed" || !matchesPracticeSet(s.practice.questions, set) || s.answers[questionId] !== response || s.answers[`__practiced_${questionId}`] !== "yes" || s.answers.__ai_consent !== "yes") throw new Error("The response or consent changed while reviewing.");
      return { ...s, answers: { ...s.answers, [`__feedback_${questionId}`]: JSON.stringify(feedback) } };
    });
    return { feedback };
  } catch (error) {
    console.warn("speaking_teen_evaluation_failure", { provider: coachingProvider(), type: error instanceof Error ? error.name : "unknown" });
    return { error: "AI feedback is temporarily unavailable. Your response is saved; you can continue or retry. No evaluation was invented." };
  }
}
