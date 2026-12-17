"use client";
import { useState, type FormEvent } from "react";
import type { Session } from "@/lib/store";
import { Button, Card } from "@/components/ui";
import { saveReflection } from "@/app/sessions/[id]/results/actions";

export function Reflection({ sessionId, initialValue }: { sessionId: string; initialValue: string }) {
  const [text, setText] = useState(initialValue);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save(event: FormEvent) {
    event.preventDefault(); setState("saving");
    try { const result = await saveReflection(sessionId, text); setState(result.ok ? "saved" : "error"); }
    catch { setState("error"); }
  }
  return <Card title="A note to yourself" className="reflection-note">
    <form onSubmit={save} className="grid gap-3">
      <label htmlFor="reflection" className="text-sm font-semibold">What will you try in your next conversation?</label>
      <p id="reflection-prompt" className="text-xs text-ink-muted">Think of one real moment with your teen. Which strategy could help, and what might you say differently?</p>
      <textarea id="reflection" aria-describedby="reflection-prompt" maxLength={2000} rows={4} value={text} onChange={e => { setText(e.target.value); setState("idle"); }} className="rounded-control border border-line bg-surface-muted p-3 text-sm" />
      <Button type="submit" variant="secondary" disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save reflection"}</Button>
      <p role="status" className="text-xs text-ink-muted">{state === "saved" ? "Reflection saved. You can return and edit it." : state === "error" ? "Your reflection couldn’t be saved. Please try again." : "Your reflection stays with this session and is not graded."}</p>
    </form>
  </Card>;
}

export function ReflectionFeature({ session }: { session: Session }) {
  return <Reflection sessionId={session.id} initialValue={session.answers.__reflection ?? ""} />;
}
