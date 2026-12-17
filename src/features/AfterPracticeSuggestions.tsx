"use client";
import { useId, useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import { requestRoundSuggestions } from "@/app/sessions/[id]/results/suggestion-actions";

export function AfterPracticeSuggestions({ sessionId, externalAI, initialText = "", initialProvider = "", initialQuestion = "" }: {
  sessionId: string; externalAI: boolean; initialText?: string; initialProvider?: string; initialQuestion?: string;
}) {
  const id = useId();
  const [question, setQuestion] = useState(initialQuestion);
  const [savedQuestion, setSavedQuestion] = useState(initialQuestion);
  const [text, setText] = useState(initialText);
  const [provider, setProvider] = useState(initialProvider);
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function ask() {
    setError("");
    startTransition(async () => {
      try {
        const result = await requestRoundSuggestions(sessionId, question, allowed);
        if (result.text) {
          setText(result.text);
          setProvider(result.provider ?? "");
          setSavedQuestion(result.question ?? "");
        } else setError(result.error ?? "Suggestions couldn’t be prepared. Please try again.");
      } catch { setError("Suggestions couldn’t be prepared. Your round is saved; please try again."); }
    });
  }

  return <Card title="Want ideas for next time?" aria-describedby={`${id}-intro`}>
    <div className="grid gap-3">
      <p id={`${id}-intro`} className="text-sm">Ask for a few practical suggestions based on the conversation you just practiced. This is optional; your reflection stays as it is.</p>
      {externalAI ? <form action={ask} className="grid gap-3">
        <label htmlFor={`${id}-question`} className="field-label">What would you like help with? (optional)</label>
        <textarea id={`${id}-question`} rows={3} maxLength={600} value={question} disabled={pending} onChange={event => setQuestion(event.target.value)} aria-describedby={`${id}-help`} className="w-full rounded-control border border-line bg-surface p-3 text-sm" />
        <p id={`${id}-help`} className="text-xs text-ink-muted">Leave this blank for suggestions about your round. Use fictional details in this shared demo.</p>
        <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={allowed} disabled={pending} onChange={event => setAllowed(event.target.checked)} className="mt-1" /><span>Allow the AI coach to use this selected round’s scenario, responses and optional question for suggestions. Leave out identifying details.</span></label>
        <Button type="submit" variant="secondary" disabled={pending || !allowed}>{pending ? "Preparing Suggestions…" : "Ask for AI suggestions"}</Button>
      </form> : <p className="text-sm" role="status">AI suggestions are unavailable right now. Your round is saved, and you can return later.</p>}
      <p role="status" aria-live="polite" aria-atomic="true" className="text-sm">{pending ? "The AI coach is considering this round…" : text ? "Your suggestions are ready below." : ""}</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {text && <section aria-label="AI suggestions for this round" className="grid gap-2 rounded-control bg-surface-muted p-4">
        <h3 className="font-semibold">Something to try</h3>
        {savedQuestion && <p className="whitespace-pre-wrap text-sm"><strong>Your question:</strong> {savedQuestion}</p>}
        <p className="whitespace-pre-wrap text-sm leading-relaxed" data-ai-suggestions>{text}</p>
        <p className="text-xs text-ink-muted">AI-supported suggestions{provider === "groq" ? " · Groq" : provider === "openai" ? " · OpenAI" : ""} · Options, not a script you have to follow.</p>
      </section>}
    </div>
  </Card>;
}
