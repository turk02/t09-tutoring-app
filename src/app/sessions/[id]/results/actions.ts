"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, getSession, isUuid, readPage, savePage, updateSession } from "@/lib/store";
import { chooseFrameworkPractice, chooseOwnScenario } from "../practice/actions";

/** Each repeat is a new attempt; never erase completed results or reflections. */
export async function tryNewSet(sessionId: string, noHints = false): Promise<void> {
  if (!isUuid(sessionId)) redirect("/");
  const source = await getSession(sessionId);
  if (!source) redirect("/");
  if (source.material.status !== "ready" || source.results.status !== "ready") redirect(`/sessions/${sessionId}/results`);
  const next = await createSession({
    kind: source.material.kind, title: source.material.title,
    text: source.material.text, pageCount: source.material.page_count,
  });
  for (let n = 1; n <= source.material.page_count; n++) {
    await savePage(next.id, n, await readPage(source.id, n));
  }
  await updateSession(next.id, s => ({ ...s, material: structuredClone(source.material) }));
  if (source.answers.__custom_scenario) await chooseOwnScenario(next.id, source.answers.__custom_scenario);
  else await chooseFrameworkPractice(next.id, "random");
  await updateSession(next.id, s => ({ ...s, answers: { ...s.answers, __practice_started: "", __previous_session: source.id, __no_hints: noHints ? "yes" : "no" } }));
  redirect(`/sessions/${next.id}/practice${noHints ? "?hints=off" : ""}`);
}
export async function saveReflection(sessionId: string, text: string): Promise<{ ok: boolean }> {
  if (!isUuid(sessionId) || !(await getSession(sessionId))) return { ok: false };
  await updateSession(sessionId, s => ({ ...s, answers: { ...s.answers, __reflection: String(text).trim().slice(0, 2000) } }));
  revalidatePath(`/sessions/${sessionId}/results`);
  return { ok: true };
}
