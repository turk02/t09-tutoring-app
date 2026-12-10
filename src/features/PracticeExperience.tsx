"use client";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, Card, Notice } from "@/components/ui";
import type { PracticeQuestion } from "@/lib/store";
import { beginOpenPractice, chooseOwnScenario, saveOpenResponse } from "@/app/sessions/[id]/practice/actions";
import { strategyForQuestion } from "./framework";
import { conversationPrompt, responseReflection } from "./open-practice";
import { isUsableScenario, practiceSetId } from "./practice-validation";
import { useConversationSpeech } from "./useConversationSpeech";

function Finish({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  const { pending } = useFormStatus();
  return <fieldset disabled={disabled || pending} aria-busy={pending} className={disabled || pending ? "opacity-50" : ""}>{children}</fieldset>;
}

const choices = [
  { id: "voice", title: "Listen and Speak", icon: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" },
  { id: "custom", title: "Work Through My Scenario", icon: "M4 4h16v11H9l-5 5V4ZM8 8h8M8 11h5" },
  { id: "text", title: "Read and Type", icon: "M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3ZM12 6v16" },
] as const;

export function PracticeExperience({ sessionId, initialQuestions, initialAnswers = {}, submit, action, noHints = false }: {
  sessionId: string; initialQuestions: PracticeQuestion[]; initialAnswers?: Record<string, string>; submit: ReactNode;
  action: (data: FormData) => Promise<void>; noHints?: boolean;
}) {
  const [mode, setMode] = useState<"text" | "voice" | null>(initialAnswers.__open_mode === "voice" ? "voice" : initialAnswers.__practice_started ? "text" : null);
  const [entry, setEntry] = useState<string | null>(mode);
  const [started, setStarted] = useState(initialAnswers.__practice_started === "yes");
  const [questions, setQuestions] = useState(initialQuestions);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [checked, setChecked] = useState<Record<string, boolean>>(() => Object.fromEntries(initialQuestions.map(q => [q.id, initialAnswers[`__practiced_${q.id}`] === "yes"])));
  const [index, setIndex] = useState(() => Math.max(0, initialQuestions.findIndex(q => initialAnswers[`__practiced_${q.id}`] !== "yes")));
  const [custom, setCustom] = useState(!!initialAnswers.__custom_scenario);
  const [scenario, setScenario] = useState(initialAnswers.__custom_scenario ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const speech = useConversationSpeech();
  const q = questions[index];
  const answer = answers[q?.id] ?? "";
  const prompt = q ? conversationPrompt(q, custom) : "";
  const situation = custom ? scenario : q?.prompt ?? "";
  const allChecked = questions.length > 0 && questions.every(q => checked[q.id]);
  const strategy = q ? strategyForQuestion(q) : null;

  function setResponse(text: string) {
    setAnswers(current => ({ ...current, [q.id]: text }));
    setChecked(current => ({ ...current, [q.id]: false }));
    setError("");
  }
  function selectChoice(choice: typeof choices[number]["id"]) {
    speech.stop(); setEntry(choice); setError("");
    if (choice === "custom") { setCustom(true); setMode(current => current ?? "text"); return; }
    if (!started) setCustom(false);
    setMode(choice);
    if (started && q) {
      // Only presentation changes: keep the question, cursor, custom context and words.
      void saveOpenResponse(sessionId, practiceSetId(questions), q.id, answer, !!checked[q.id], choice).catch(() => setError("Your words are still here, but the draft couldn’t save. Please retry before leaving."));
      if (choice === "voice") speech.speak(situation, prompt);
    }
  }
  async function begin(random = false) {
    speech.stop(); setError(""); setBusy(true);
    try {
      const saved = custom ? await chooseOwnScenario(sessionId, scenario) : await beginOpenPractice(sessionId, random ? "random" : undefined);
      setQuestions(saved.questions); setAnswers(saved.answers);
      setChecked(Object.fromEntries(saved.questions.map(q => [q.id, saved.answers[`__practiced_${q.id}`] === "yes"])));
      setIndex(0); setStarted(true);
      if (mode === "voice") speech.speak(custom ? scenario : saved.questions[0].prompt, conversationPrompt(saved.questions[0], custom));
    } catch { setError("The practice couldn’t start. Reload to resume saved work, or try again."); }
    finally { setBusy(false); }
  }
  async function checkResponse() {
    if (!answer.trim() || !mode) return;
    speech.stop(); setBusy(true); setError("");
    try {
      await saveOpenResponse(sessionId, practiceSetId(questions), q.id, answer, true, mode);
      setChecked(current => ({ ...current, [q.id]: true }));
    } catch { setError("Your response couldn’t save. Please try again before continuing."); }
    finally { setBusy(false); }
  }
  function go(next: number) {
    speech.stop(); setIndex(next); setError("");
    if (mode === "voice") speech.speak(custom ? scenario : questions[next].prompt, conversationPrompt(questions[next], custom));
  }

  return <form action={action} className="grid gap-4" onSubmit={event => {
    if (!allChecked || busy) { event.preventDefault(); setError("Practice a response to every prompt before viewing results."); }
    else speech.stop();
  }}>
    <input type="hidden" name="practice_set" value={practiceSetId(questions)} />
    <input type="hidden" name="practice_hints" value={noHints ? "off" : "on"} />
    <Card>
      <h1 className="mb-3 font-display text-lg font-extrabold">How would you like to practice?</h1>
      <div className="practice-mode" role="group" aria-label="Practice choices">
        {choices.map(choice => <button key={choice.id} type="button" aria-pressed={entry === choice.id} disabled={busy || (started && choice.id === "custom")} onClick={() => selectChoice(choice.id)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={choice.icon} /></svg>
          <span>{choice.title}</span>
        </button>)}
      </div>
      <p className="mt-3 text-xs text-ink-muted">Speak or type in your own words. You can switch without losing your scenario or response.</p>
      {speech.notice && <p className="mt-3 text-xs text-ink-muted" role="status">{speech.notice}</p>}
    </Card>

    {mode && !started && <Card title={custom ? "Work Through My Scenario" : "Ready to practice?"}>
      {custom ? <>
        <label className="field-label" htmlFor="own-scenario">Describe the situation with your teen</label>
        <textarea id="own-scenario" value={scenario} onChange={e => setScenario(e.target.value)} maxLength={2000} rows={5} className="my-3 w-full rounded-control border border-line bg-surface-muted p-3 text-sm" />
        <p className="mb-4 text-xs text-ink-muted">Work through the same situation in three steps: connect, share what matters, and plan together.</p>
      </> : <p className="mb-4 text-sm">Try five conversations using the framework you just explored. {noHints ? "Practice without hints." : "There are no answer choices—make the words your own."}</p>}
      <Button disabled={busy || (custom && !scenario.trim())} className="w-full" onClick={() => void begin()}>{busy ? "Preparing…" : custom ? "Practice my scenario →" : "Use the current five scenarios"}</Button>
      {!custom && <Button disabled={busy} variant="quiet" className="mt-2 w-full" onClick={() => void begin(true)}>Try random scenarios</Button>}
    </Card>}

    {started && mode && q && <>
      {!isUsableScenario(q) ? <Card title="This conversation needs replacing">
        <p className="mb-4 text-sm">Choose a fresh framework set to continue.</p>
        <Button disabled={busy} onClick={() => void begin(true)}>Use framework scenarios →</Button>
      </Card> : <>
        <div className="flex items-center justify-between text-xs text-ink-muted"><span>{custom ? "Step" : "Scenario"} {index + 1} of {questions.length}</span><span className="domain-chip">{custom ? "Your scenario" : strategy?.domain ?? "Practice"}</span></div>
        <progress className="scenario-progress" aria-label="Scenario progress" value={index + 1} max={questions.length}>{index + 1} of {questions.length}</progress>
        <Card>
          <p className="mb-3 text-xs font-bold tracking-wide text-accent">{custom ? "YOUR SITUATION" : "THE SITUATION"}</p>
          <p data-scenario-prompt className="whitespace-pre-wrap text-sm leading-relaxed">{situation}</p>
          <p data-practice-prompt className="mt-4 text-sm font-semibold leading-relaxed">{prompt}</p>
          {mode === "voice" && <div className="my-4 grid gap-2">
            <Button variant="secondary" onClick={() => speech.speaking ? speech.stop() : speech.speak(situation, prompt)}>{speech.speaking ? "Stop reading" : "Read scenario aloud"}</Button>
            <Button variant="secondary" disabled={busy || checked[q.id]} onClick={() => speech.listen(answer, setResponse)}>{speech.listening ? "Stop listening" : "Speak a response"}</Button>
          </div>}
          <div data-question-type={q.type} className="mt-4">
            <label htmlFor="typed-answer" className="field-label">{mode === "voice" ? "Your spoken response" : "Your response"}</label>
            <textarea id="typed-answer" value={answer} readOnly={mode === "voice" || checked[q.id]} maxLength={4000} rows={5} onChange={e => setResponse(e.target.value)} className="mt-2 w-full rounded-control border border-line bg-surface-muted p-3 text-sm leading-relaxed" />
          </div>
          {mode === "voice" && <p className="mt-2 text-xs text-ink-muted">Your words appear here as you speak. Choose Read and Type to edit or continue writing.</p>}
          {!checked[q.id] && <Button className="mt-4 w-full" disabled={!answer.trim() || busy} onClick={() => void checkResponse()}>{busy ? "Saving…" : "Submit Response →"}</Button>}
        </Card>
        {checked[q.id] && <section className="rounded-card border border-accent bg-accent-soft p-4 text-sm" aria-live="polite">
          <h2 className="font-bold">A moment to notice</h2>
          <p className="mt-2">{responseReflection(q)}</p>
          <p className="mt-3 text-xs text-ink-muted">This is a reflection prompt, not a right-or-wrong grade or a prediction of your teen’s reaction.</p>
          <div className="mt-4 grid gap-2">
            <Button variant="secondary" onClick={() => { setChecked(current => ({ ...current, [q.id]: false })); }}>Revise my response</Button>
            {index < questions.length - 1 && <Button onClick={() => go(index + 1)}>Next {custom ? "step" : "scenario"} →</Button>}
          </div>
        </section>}
        <div className="flex items-center justify-between gap-2"><Button variant="quiet" disabled={index === 0 || busy} onClick={() => go(index - 1)}>← Previous</Button><span className="text-xs text-ink-muted">{Object.values(checked).filter(Boolean).length} of {questions.length} practiced</span><Button variant="quiet" disabled={!checked[q.id] || index === questions.length - 1 || busy} onClick={() => go(index + 1)}>Next →</Button></div>
        {allChecked && <Finish disabled={busy}>{submit}</Finish>}
      </>}
    </>}
    {questions.map(q => <input key={q.id} type="hidden" name={`q_${q.id}`} value={answers[q.id] || ""} />)}
    {error && <Notice tone="danger">{error}</Notice>}
  </form>;
}
