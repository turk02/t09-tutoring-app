"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { generateRoundReflection } from "@/app/sessions/[id]/results/reflection-actions";
import { reflectionMailto } from "./reflection-content";

export function SavedRoundReflection({ sessionId, initialText, personalReflection, provider, stale, externalAI, initialConsent }: {
  sessionId: string; initialText: string; personalReflection: string; provider: string; stale: boolean; externalAI: boolean; initialConsent: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [source, setSource] = useState(provider);
  const [allowed, setAllowed] = useState(initialConsent);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [emailOpen, setEmailOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("My Speaking Teen reflection");
  const [body, setBody] = useState("");
  const selectedReflection = text || personalReflection;
  let mailto = "";
  try { mailto = reflectionMailto(recipient, subject, body); } catch { /* editable incomplete address */ }

  function generate() {
    setError("");
    startTransition(async () => {
      try {
        const result = await generateRoundReflection(sessionId, allowed);
        if (result.text) { setText(result.text); setSource(result.provider ?? "framework"); router.refresh(); }
        else setError(result.error ?? "The reflection couldn’t be prepared. Please try again.");
      } catch { setError("The reflection couldn’t be prepared. Your round is saved."); }
    });
  }
  return <div className="grid gap-3">
    {text ? <>
      <p className="whitespace-pre-wrap text-sm leading-relaxed" data-saved-reflection>{text}</p>
      <p className="text-xs text-ink-muted">{source === "framework" ? "Framework reflection · not AI-generated" : source === "groq" ? "AI-supported reflection · Groq" : "AI-supported reflection · OpenAI"}{stale ? " · last successfully retrieved framework version" : ""}</p>
    </> : <>
      <p className="text-sm">Your completed conversation is saved. Prepare a short reflection grounded in your own words and the current framework.</p>
      {externalAI && <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={allowed} onChange={e => setAllowed(e.target.checked)} className="mt-1" /><span>Allow the AI coach to use this round’s scenario and responses for this reflection. Leave out identifying details.</span></label>}
      <Button disabled={pending || (externalAI && !allowed)} onClick={generate}>{pending ? "Preparing Reflection…" : "Prepare My Reflection"}</Button>
    </>}
    {personalReflection && <details className="text-sm"><summary className="cursor-pointer font-semibold">Your saved personal reflection</summary><p className="mt-2 whitespace-pre-wrap">{personalReflection}</p></details>}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <Button variant="secondary" disabled={!selectedReflection} onClick={() => { setBody(selectedReflection); setRecipient(""); setSubject("My Speaking Teen reflection"); setEmailOpen(true); }}>Email Reflection to Myself</Button>
    {emailOpen && <section role="dialog" aria-label="Email reflection draft" className="grid gap-3 rounded-control border border-line bg-surface-muted p-4">
      <h3 className="text-sm font-bold">Email Reflection to Myself</h3>
      <p className="text-xs text-ink-muted">Only this reflection is included. Edit it and choose a recipient; you send it from your email app.</p>
      <label htmlFor={`email-to-${sessionId}`} className="field-label">To</label>
      <input id={`email-to-${sessionId}`} type="email" value={recipient} onChange={e => setRecipient(e.target.value)} className="rounded-control border border-line bg-surface p-3 text-sm" />
      <label htmlFor={`email-subject-${sessionId}`} className="field-label">Subject</label>
      <input id={`email-subject-${sessionId}`} value={subject} onChange={e => setSubject(e.target.value)} className="rounded-control border border-line bg-surface p-3 text-sm" />
      <label htmlFor={`email-body-${sessionId}`} className="field-label">Reflection</label>
      <textarea id={`email-body-${sessionId}`} rows={7} value={body} onChange={e => setBody(e.target.value)} className="rounded-control border border-line bg-surface p-3 text-sm" />
      {!mailto && <p role="status" className="text-xs text-danger">Enter one email address or leave To blank to choose it in your email app.</p>}
      <a href={mailto || undefined} aria-disabled={!mailto} className="btn btn-primary rounded-control bg-accent p-3 text-center text-sm text-accent-ink" onClick={event => { if (!mailto) event.preventDefault(); }}>Open in My Email App</a>
      <Button variant="quiet" onClick={() => setEmailOpen(false)}>Close Draft</Button>
    </section>}
  </div>;
}
