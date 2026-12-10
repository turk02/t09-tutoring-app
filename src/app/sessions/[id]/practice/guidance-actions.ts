"use server";
import { getProfile, getSession } from "@/lib/store";
import { getLiveFramework } from "@/features/live-framework";
import { nextStep } from "@/features/framework-coach";
import { matchesPracticeSet } from "@/features/practice-validation";
import { coachingProvider, usesExternalAI } from "@/features/coach-config";

export async function suggestNextStep(sessionId: string, set: string, questionId: string | null, situation: string, draft: string, consent = false) {
  const session = await getSession(sessionId);
  if (!session || session.status === "completed" || !matchesPracticeSet(session.practice.questions, set)) return { error: "This round changed. Reload before requesting guidance." };
  if (usesExternalAI() && (consent !== true || session.answers.__ai_consent !== "yes")) return { error: "Allow the AI coach to use this round's words before requesting guidance." };
  const { snapshot, stale } = await getLiveFramework();
  if (!snapshot) return { error: "Framework guidance is temporarily unavailable. Your words are still here." };
  const q = session.practice.questions.find(q => q.id === questionId);
  if (questionId && !q) return { error: "This round changed. Reload before requesting guidance." };
  // Setup may contain a newly edited prefilled situation; only a started question
  // should use the persisted scenario as the authority.
  const currentSituation = questionId ? session.answers.__custom_scenario ?? String(situation).trim().slice(0, 2000) : String(situation).trim().slice(0, 2000);
  if (!currentSituation) return { error: "Describe the situation first." };
  try {
    const profile = await getProfile();
    const suggestion = await nextStep(snapshot, { situation: currentSituation, prompt: q?.prompt ?? "Preparing to begin this conversation", name: profile?.learnerName ?? "",
      responses: questionId ? session.practice.questions.map(q => session.answers[q.id]).filter(Boolean) : [], draft: String(draft).slice(0, 4000) });
    return { suggestion, stale };
  } catch (error) {
    console.warn("speaking_teen_guidance_failure", { provider: coachingProvider(), type: error instanceof Error ? error.name : "unknown" });
    return { error: "Guidance is temporarily unavailable. You can keep typing or try again later." };
  }
}
