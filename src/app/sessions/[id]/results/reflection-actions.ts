"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getProfile, getSession, updateSession } from "@/lib/store";
import { getLiveFramework } from "@/features/live-framework";
import { reflectOnRound } from "@/features/framework-coach";
import { usesExternalAI } from "@/features/coach-config";

export async function generateRoundReflection(sessionId: string, consent = false): Promise<{ text?: string; provider?: string; error?: string }> {
  const session = await getSession(sessionId);
  if (!session || session.status !== "completed") return { error: "Complete this round before requesting a reflection." };
  if (session.answers.__ai_reflection) return { text: session.answers.__ai_reflection, provider: session.answers.__reflection_provider };
  if (usesExternalAI() && session.answers.__ai_consent !== "yes" && consent !== true) return { error: "Allow the AI coach to use this round's responses before requesting a reflection." };
  const { snapshot, stale } = await getLiveFramework();
  if (!snapshot) return { error: "Framework guidance is temporarily unavailable. Your completed round is saved." };
  const job = randomUUID();
  const now = Date.now();
  try {
    const claimed = await updateSession(sessionId, s => {
      if (s.answers.__ai_reflection) return s;
      if (s.answers.__reflection_job && now - Number(s.answers.__reflection_job_at) < 90000) throw new Error("Reflection already being prepared");
      return { ...s, answers: { ...s.answers, __ai_consent: "yes", __reflection_job: job, __reflection_job_at: String(now) } };
    });
    if (claimed.answers.__ai_reflection) return { text: claimed.answers.__ai_reflection, provider: claimed.answers.__reflection_provider };
    const profile = await getProfile();
    const reflection = await reflectOnRound(snapshot, { name: profile?.learnerName ?? "", situation: session.answers.__custom_scenario ?? session.practice.questions.map(q => q.prompt).join("\n"),
      prompt: "Reflect on the completed conversation practice", responses: session.practice.questions.map(q => session.answers[q.id]).filter(Boolean) });
    const saved = await updateSession(sessionId, s => s.answers.__reflection_job !== job || s.answers.__ai_reflection ? s : ({ ...s,
      answers: { ...s.answers, __ai_reflection: reflection.text, __reflection_provider: reflection.provider, __reflection_strategy: reflection.strategy, __reflection_framework_revision: snapshot.revision,
        __reflection_framework_stale: stale ? "yes" : "no", __reflection_job: "", __reflection_error: "" },
      results: { ...s.results, summary: reflection.text },
    }));
    revalidatePath(`/sessions/${sessionId}/results`);
    return { text: saved.answers.__ai_reflection, provider: saved.answers.__reflection_provider };
  } catch {
    await updateSession(sessionId, s => s.answers.__reflection_job !== job ? s : ({ ...s, answers: { ...s.answers, __reflection_job: "", __reflection_error: "Reflection is temporarily unavailable. Your round is saved; please try again later." } })).catch(() => undefined);
    return { error: "Reflection is temporarily unavailable. Your round is saved; please try again later." };
  }
}
