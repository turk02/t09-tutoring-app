"use server";

import { redirect } from "next/navigation";
import { createSession, isUuid, pageCountOnDisk, updateSession } from "@/lib/store";
import { MAX_PAGES } from "@/lib/upload/prepare";
import { domains } from "@/features/framework";
import { getLiveFramework } from "@/features/live-framework";
import { chooseFrameworkPractice } from "../[id]/practice/actions";

const MAX_TEXT = 20_000;

/** Creates the session shell so the browser has somewhere to upload pages to. */
export async function startSession(): Promise<{ sessionId: string } | { error: string }> {
  const session = await createSession({ kind: "text", title: "", text: null, pageCount: 0 });
  return { sessionId: session.id };
}

/** After any pages are uploaded: records the material so the reading can start. */
export async function saveMaterial(input: {
  sessionId: string;
  text: string;
  pageCount: number;
}): Promise<{ ok: true } | { error: string }> {
  if (!isUuid(input.sessionId)) return { error: "Something went wrong. Please start again." };
  const text = input.text.trim().slice(0, MAX_TEXT);
  if (!Number.isInteger(input.pageCount) || input.pageCount < 0 || input.pageCount > MAX_PAGES) {
    return { error: "Something went wrong with the pages. Please start again." };
  }
  if (!text && !input.pageCount) return { error: "Add some text or upload a photo or PDF first." };
  if (input.pageCount && (await pageCountOnDisk(input.sessionId)) < input.pageCount) {
    return { error: "Some pages didn't finish uploading. Please try again." };
  }

  try {
    await updateSession(input.sessionId, (s) => ({
      ...s,
      material: {
        ...s.material,
        kind: input.pageCount ? "pages" : "text",
        text: text || null,
        page_count: input.pageCount,
      },
    }));
  } catch {
    return { error: "Something went wrong. Please start again." };
  }
  return { ok: true };
}

/** One Information screen: load verified private content, then go directly to Practice. */
export async function useSample(form: FormData): Promise<never> {
  const { snapshot } = await getLiveFramework();
  if (!snapshot) redirect("/sessions/new");
  const focus = snapshot.strategies.find(s => s.id === form.get("focus"))?.id ?? snapshot.strategies[0].id;
  const session = await createSession({ kind: "text", title: "Speaking Teen practice", text: snapshot.text });
  await updateSession(session.id, s => ({ ...s, material: { ...s.material, status: "ready", summary: snapshot.title,
    key_ideas: domains.map((domain, i) => ({ id: `k${i + 1}`, title: domain, explanation: snapshot.strategies.filter(s => s.domain === domain).map(s => `${s.title}\n${s.text}`).join("\n\n") })) },
    answers: { __focus: focus, __framework_revision: snapshot.revision } }));
  await chooseFrameworkPractice(session.id, focus);
  redirect(`/sessions/${session.id}/practice`);
}
