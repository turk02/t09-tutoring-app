"use client";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, Card, Notice } from "@/components/ui";
import type { PracticeQuestion } from "@/lib/store";
import { beginOpenPractice, chooseOwnScenario, restartOpenPractice, saveOpenResponse, setRoundConsent } from "@/app/sessions/[id]/practice/actions";
import { suggestNextStep } from "@/app/sessions/[id]/practice/guidance-actions";
import { reviewOpenResponse } from "@/app/sessions/[id]/practice/feedback-actions";
import { conversationPrompt } from "./open-practice";
import { situationOnly } from "./conversation-setup";
import { savedFeedback } from "./response-feedback";
import { FRAMEWORK_URL } from "./framework";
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

export function PracticeExperience({ sessionId, initialQuestions, initialAnswers = {}, submit, action, noHints = false, parentName = "", externalAI = false }: {
  sessionId: string; initialQuestions: PracticeQuestion[]; initialAnswers?: Record<string, string>; submit: ReactNode;
  action: (data: FormData) => Promise<void>; noHints?: boolean; parentName?: string; externalAI?: boolean;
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
  // Feedback is a new processing purpose: saved legacy consent is not a fresh opt-in.
  const [consent, setConsent] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [count, setCount] = useState(Number(initialAnswers.__conversation_count) || 3);
  const [suggestion, setSuggestion] = useState<{ step: string; why: string; strategy: string; provider: string; stale?: boolean } | null>(null);
  const speech = useConversationSpeech();
  const q = questions[index];
  const answer = answers[q?.id] ?? "";
  const prompt = q ? conversationPrompt(q, custom) : "";
  const situation = custom ? scenario : situationOnly(q?.prompt ?? "");
  const feedback = q ? savedFeedback(answers, q.id) : null;
  const allChecked = questions.length > 0 && questions.every(q => checked[q.id]);

  function setResponse(text: string) {
    setAnswers(current => ({ ...current, [q.id]: text }));
    setChecked(current => ({ ...current, [q.id]: false }));
    setError("");
    setSuggestion(null);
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
      const saved = custom ? await chooseOwnScenario(sessionId, scenario, consent, count) : await beginOpenPractice(sessionId, random ? "random" : undefined, consent, count);
      setQuestions(saved.questions); setAnswers(saved.answers);
      setChecked(Object.fromEntries(saved.questions.map(q => [q.id, saved.answers[`__practiced_${q.id}`] === "yes"])));
      setIndex(0); setStarted(true);
      if (mode === "voice") speech.speak(custom ? scenario : situationOnly(saved.questions[0].prompt), conversationPrompt(saved.questions[0], custom));
    } catch { setError("The practice couldn’t start. Reload to resume saved work, or try again."); }
    finally { setBusy(false); }
  }
  async function checkResponse() {
    if (!answer.trim() || !mode) return;
    speech.stop(); setBusy(true); setError("");
    try {
      const result = await reviewOpenResponse(sessionId, practiceSetId(questions), q.id, answer, mode, consent);
      setAnswers(current => { const next = { ...current }; delete next[`__feedback_${q.id}`]; if (result.feedback) next[`__feedback_${q.id}`] = JSON.stringify(result.feedback); return next; });
      setChecked(current => ({ ...current, [q.id]: true }));
      if (result.error) setError(result.error);
    } catch { setError("Your response couldn’t save. Please try again before continuing."); }
    finally { setBusy(false); }
  }
  function go(next: number) {
    speech.stop(); setIndex(next); setError(""); setSuggestion(null);
    if (mode === "voice") speech.speak(custom ? scenario : situationOnly(questions[next].prompt), conversationPrompt(questions[next], custom));
  }

  async function changeConsent(allowed: boolean) {
    setBusy(true); setError("");
    try { await setRoundConsent(sessionId, practiceSetId(questions), allowed); setConsent(allowed); }
    catch { setError("Your preference couldn’t save. Please try again."); }
    finally { setBusy(false); }
  }
  async function requestStep() {
    speech.stop(); setBusy(true); setError("");
    try {
      const result = await suggestNextStep(sessionId, practiceSetId(questions), started ? q?.id ?? null : null, scenario, answer, consent);
      if (result.error) setError(result.error);
      else if (result.suggestion) setSuggestion({ ...result.suggestion, stale: result.stale });
    } catch { setError("Guidance is temporarily unavailable. Your words are still here."); }
    finally { setBusy(false); }
  }
  async function restart() {
    speech.stop(); setBusy(true); setError("");
    try {
      const saved = await restartOpenPractice(sessionId, practiceSetId(questions));
      setQuestions(saved.questions); setAnswers(saved.answers); setChecked({}); setIndex(0); setStarted(false);
      setMode(null); setEntry(null); setCustom(!!saved.answers.__custom_scenario);
      setScenario(saved.answers.__custom_scenario ?? ""); setSuggestion(null); setConfirmRestart(false);
    } catch { setError("This round couldn’t restart. Reload to resume your saved work."); }
    finally { setBusy(false); }
  }

  return <form action={action} className="grid gap-4" onSubmit={event => {
    if (!allChecked || busy) { event.preventDefault(); setError("Practice a response to every prompt before viewing results."); }
    else speech.stop();
  }}>
    <input type="hidden" name="practice_set" value={practiceSetId(questions)} />
    <input type="hidden" name="practice_hints" value={noHints ? "off" : "on"} />
    <input type="hidden" name="current_ai_consent" value={consent ? "yes" : "no"} />
    <Card>
      <h1 className="mb-3 font-display text-lg font-extrabold">{parentName ? `${parentName}, how` : "How"} would you like to practice?</h1>
      {started && <Button variant="quiet" disabled={busy} className="mb-3" onClick={() => { speech.stop(); setConfirmRestart(true); }}>Restart Practice</Button>}
      {started && confirmRestart && <div role="alert" className="mb-4 rounded-control border border-line p-3 text-sm">
        <p>Restart this round? Its responses will be cleared. Earlier completed rounds and reflections stay saved.</p>
        <div className="mt-3 flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void restart()}>Restart This Round</Button><Button variant="quiet" onClick={() => setConfirmRestart(false)}>Keep Practicing</Button></div>
      </div>}
      <div className="practice-mode" role="group" aria-label="Practice choices">
        {choices.map(choice => <button key={choice.id} type="button" aria-pressed={entry === choice.id} disabled={busy || (started && choice.id === "custom")} onClick={() => selectChoice(choice.id)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={choice.icon} /></svg>
          <span>{choice.title}</span>
        </button>)}
      </div>
      <p className="mt-3 text-xs text-ink-muted">Speak or type in your own words. You can switch without losing your scenario or response.</p>
      {externalAI && <label className="mt-4 flex items-start gap-2 text-xs leading-relaxed">
        <input type="checkbox" checked={consent} disabled={busy} onChange={e => void changeConsent(e.target.checked)} className="mt-1" />
        <span>Allow the AI coach to use this round’s scenario and responses for feedback, guidance and a reflection. Leave out identifying details. You can practice without it.</span>
      </label>}
      {speech.notice && <p className="mt-3 text-xs text-ink-muted" role="status">{speech.notice}</p>}
    </Card>

    {mode && !started && <Card title={custom ? "Work Through My Scenario" : "Ready to practice?"}>
      <label className="field-label" htmlFor="conversation-count">Number of conversations</label>
      <select id="conversation-count" value={count} disabled={busy} onChange={e => setCount(Number(e.target.value))} className="mb-4 mt-2 w-full rounded-control border border-line bg-surface p-3 text-sm">
        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} {n === 1 ? "conversation" : "conversations"}</option>)}
      </select>
      {custom ? <>
        <label className="field-label" htmlFor="own-scenario">Describe the situation with your teen</label>
        <div className="relative my-3">
          <textarea id="own-scenario" value={scenario} onChange={e => { if (speech.listening) speech.stop(); setScenario(e.target.value); setSuggestion(null); }} maxLength={2000} rows={5} className="w-full rounded-control border border-line bg-surface-muted p-3 pb-14 text-sm" />
          <button type="button" disabled={busy} onClick={() => speech.listen(scenario, words => { setScenario(words); setSuggestion(null); }, 2000)} aria-label={speech.listening ? "Stop scenario dictation" : "Dictate my scenario"} aria-pressed={speech.listening} className="absolute bottom-3 right-3 rounded-full border border-line bg-surface p-3 text-accent">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={choices[0].icon} /></svg>
          </button>
        </div>
        <p className="mb-3 text-xs text-ink-muted">Speak or type into the same field, then review and edit your words before starting. Your browser’s speech service may process audio.</p>
        <p className="mb-4 text-xs text-ink-muted">Rehearse this same situation in {count} {count === 1 ? "conversation" : "independent conversations"}, without adding new dialogue from your teen.</p>
      </> : <p className="mb-4 text-sm">Try {count} {count === 1 ? "conversation" : "conversations"}. There are no answer choices—make the words your own.</p>}
      <Button disabled={busy || (custom && !scenario.trim())} className="w-full" onClick={() => void begin()}>{busy ? "Preparing…" : custom ? "Practice my scenario →" : "Begin Practice →"}</Button>
      {!custom && <Button disabled={busy} variant="quiet" className="mt-2 w-full" onClick={() => void begin(true)}>Try random scenarios</Button>}
    </Card>}

    {started && mode && q && <>
      {!isUsableScenario(q) ? <Card title="This conversation needs replacing">
        <p className="mb-4 text-sm">Choose a fresh framework set to continue.</p>
        <Button disabled={busy} onClick={() => void begin(true)}>Use framework scenarios →</Button>
      </Card> : <>
        <div className="flex items-center justify-between text-xs text-ink-muted"><span>Conversation {index + 1} of {questions.length}</span><span className="domain-chip">{custom ? "Your scenario" : "Practice"}</span></div>
        <progress className="scenario-progress" aria-label="Conversation progress" value={index + 1} max={questions.length}>{index + 1} of {questions.length}</progress>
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
            <textarea id="typed-answer" value={answer} readOnly={checked[q.id] || busy} maxLength={4000} rows={5} onChange={e => { if (speech.listening) speech.stop(); setResponse(e.target.value); }} className="mt-2 w-full rounded-control border border-line bg-surface-muted p-3 text-sm leading-relaxed" />
          </div>
          {mode === "voice" && <p className="mt-2 text-xs text-ink-muted">Your words appear here as you speak. Review or edit them here, or choose Read and Type to continue.</p>}
          {!checked[q.id] && <Button className="mt-4 w-full" disabled={!answer.trim() || busy} onClick={() => void checkResponse()}>{busy ? "Reviewing your words…" : "Submit Response →"}</Button>}
        </Card>
        {checked[q.id] && <section className="rounded-card border border-accent bg-accent-soft p-4 text-sm" aria-live="polite">
          <h2 className="font-bold">A Moment to Notice</h2>
          {feedback ? <div data-feedback-provider={feedback.provider} className="mt-3 grid gap-3">
            {"text" in feedback ? <>
              <p className="whitespace-pre-wrap leading-relaxed">{feedback.text}</p>
              <p className="text-xs text-ink-muted">AI parenting coach · {feedback.provider === "groq" ? "Groq" : "OpenAI"}</p>
            </> : <>
            <p className="text-xs font-semibold">Focus area: {feedback.focus}</p>
            {feedback.evidence && <p>Your words: “{feedback.evidence}”</p>}
            <div><h3 className="font-bold">What might your teen need, and did your response address it?</h3><p className="mt-1">{feedback.need}</p></div>
            <div><h3 className="font-bold">Did your response move the situation forward?</h3><p className="mt-1">{feedback.progress}</p></div>
            {feedback.revision ? <div><h3 className="font-bold">One optional revision</h3><p className="mt-1">“{feedback.revision}”</p><p className="mt-1">{feedback.why}</p></div> : <p>You can continue with this response—no rewrite needed.</p>}
            <p className="text-xs text-ink-muted">AI feedback ({feedback.provider === "groq" ? "Groq" : "OpenAI"}), not a score or a prediction of your teen’s reaction.{feedback.stale ? " Using the last verified framework; refresh was unavailable." : ""}</p>
            <details className="text-xs"><summary className="cursor-pointer font-semibold">Guidance sources</summary><ul className="mt-2 grid gap-2"><li><a href={FRAMEWORK_URL} target="_blank" rel="noreferrer" className="underline">Developmental Communication Framework</a></li><li><a href={feedback.source.url} target="_blank" rel="noreferrer" className="underline">{feedback.source.title}</a></li></ul></details>
            </>}
          </div> : <><p className="mt-2">Your response is saved. You can request feedback or continue without it.</p><Button className="mt-3" variant="secondary" disabled={busy} onClick={() => void checkResponse()}>{busy ? "Reviewing…" : "Request AI feedback"}</Button></>}
          <div className="mt-4 grid gap-2">
            <Button disabled={busy} variant="secondary" onClick={() => { setChecked(current => ({ ...current, [q.id]: false })); }}>Revise my response</Button>
            {index < questions.length - 1 && <Button disabled={busy} onClick={() => go(index + 1)}>Next conversation →</Button>}
          </div>
        </section>}
        <div className="flex items-center justify-between gap-2"><Button variant="quiet" disabled={index === 0 || busy} onClick={() => go(index - 1)}>← Previous</Button><span className="text-xs text-ink-muted">{Object.values(checked).filter(Boolean).length} of {questions.length} practiced</span><Button variant="quiet" disabled={!checked[q.id] || index === questions.length - 1 || busy} onClick={() => go(index + 1)}>Next →</Button></div>
        {allChecked && <Finish disabled={busy}>{submit}</Finish>}
      </>}
    </>}
    {custom && <Card title="A next step for your situation">
      <Button disabled={busy || !scenario.trim()} variant="secondary" className="w-full" onClick={() => void requestStep()}>{busy ? "Please wait…" : "Suggest Next Step"}</Button>
      {externalAI && !consent && <p className="mt-3 text-xs text-ink-muted">Allow the AI coach above to request guidance. Your place and draft won’t change.</p>}
      {suggestion && <div aria-live="polite" className="mt-4 grid gap-2 text-sm">
        <p>{parentName ? `${parentName}, one` : "One"} possible next step:</p><p className="font-semibold">{suggestion.step}</p><p>{suggestion.why}</p>
        <p className="text-xs text-ink-muted">From the framework: {suggestion.strategy}{suggestion.stale ? " · last successfully retrieved version" : ""}</p>
        {suggestion.provider === "framework" && <p className="text-xs text-ink-muted">From the guide, not AI-generated.</p>}
      </div>}
    </Card>}
    {questions.map(q => <input key={q.id} type="hidden" name={`q_${q.id}`} value={answers[q.id] || ""} />)}
    {error && <Notice tone="danger">{error}</Notice>}
  </form>;
}
