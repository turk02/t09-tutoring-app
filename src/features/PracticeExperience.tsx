"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, Card, Notice } from "@/components/ui";
import type { PracticeQuestion } from "@/lib/store";
import { chooseFrameworkPractice } from "@/app/sessions/[id]/practice/actions";
import { strategies, strategyForQuestion } from "./framework";
import { isUsableScenario, practiceSetId } from "./practice-validation";

interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: { results: { [i: number]: { [i: number]: { transcript: string } } } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

function Finish({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  const { pending } = useFormStatus();
  return <fieldset disabled={disabled || pending} aria-busy={pending} className={disabled || pending ? "opacity-50" : ""}>{children}</fieldset>;
}

export function PracticeExperience({ sessionId, initialQuestions, submit, action, noHints = false }: {
  sessionId: string; initialQuestions: PracticeQuestion[]; submit: ReactNode;
  action: (data: FormData) => Promise<void>; noHints?: boolean;
}) {
  const [mode, setMode] = useState<"text" | "voice" | null>(null);
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState(initialQuestions);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [first, setFirst] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState("validate");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const q = questions[index];
  const strategy = strategyForQuestion(q);
  const selected = strategies.find(s => s.id === focus)!;
  const allChecked = questions.every(q => checked[q.id]);
  const answer = answers[q.id] || "";
  const right = answer === q.answer;
  const usable = isUsableScenario(q);

  useEffect(() => () => {
    recognition.current?.abort();
    window.speechSynthesis?.cancel();
  }, []);
  function stopAudio() {
    recognition.current?.abort();
    window.speechSynthesis?.cancel();
    setListening(false);
    setSpeaking(false);
  }
  function selectMode(next: "text" | "voice") {
    stopAudio(); setMode(next); setSpeechNotice("");
    if (next === "voice" && (!("speechSynthesis" in window) || !((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition))) {
      setSpeechNotice("Some speech features aren’t supported in this browser. You can always type or select a response below.");
    }
  }
  function readScenario() {
    if (!("speechSynthesis" in window)) return setSpeechNotice("Read-aloud is unavailable. The complete scenario is shown below.");
    if (speaking) { stopAudio(); return; }
    window.speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(q.prompt + " " + Object.entries(q.choices ?? {}).map(([l, text]) => l + ". " + text).join(" "));
    words.rate = 0.92;
    words.onend = () => setSpeaking(false);
    words.onerror = () => { setSpeaking(false); setSpeechNotice("Audio could not play. You can read the scenario and select a response."); };
    window.speechSynthesis.speak(words); setSpeaking(true);
  }
  function startListening() {
    const Speech = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!Speech) return setSpeechNotice("Voice input isn’t supported here. Type a letter or select a response instead.");
    if (listening) { recognition.current?.stop(); return; }
    window.speechSynthesis?.cancel(); setSpeaking(false);
    const rec = new Speech();
    rec.lang = "en-US"; rec.interimResults = false; rec.continuous = false;
    rec.onresult = event => {
      const value = event.results[0][0].transcript;
      setTranscript(value);
      const letter = value.trim().replace(/[.!?,]/g, "").replace(/^((option|answer|choice|letter)\s+)/i, "").toUpperCase();
      const mapped = ({ AY: "A", BEE: "B", BE: "B", SEE: "C", SEA: "C", DEE: "D" } as Record<string, string>)[letter] ?? letter;
      if (q.choices?.[mapped]) setAnswers(a => ({ ...a, [q.id]: mapped }));
      else setSpeechNotice("Your words are shown below. Select the response that best matches, or type A, B, C, or D.");
    };
    rec.onerror = event => { setListening(false); setSpeechNotice(event.error === "not-allowed" ? "Microphone access was denied. You can type or select a response instead." : "Voice input stopped. Try again, type a letter, or select a response."); };
    rec.onend = () => setListening(false);
    recognition.current = rec;
    try { rec.start(); setListening(true); setSpeechNotice("Listening… say A, B, C, or D."); }
    catch { setSpeechNotice("Voice input could not start. Type or select a response instead."); }
  }
  async function begin(choice?: string) {
    setError(""); setBusy(true);
    try {
      if (choice) setQuestions(await chooseFrameworkPractice(sessionId, choice));
      setStarted(true); setIndex(0); setAnswers({}); setFirst({}); setChecked({}); setHints({});
    } catch { setError("The practice set couldn’t start. Please try again."); }
    finally { setBusy(false); }
  }
  function checkAnswer() {
    if (!answer) return setError("Choose or type a response first.");
    setError("");
    setFirst(a => ({ ...a, [q.id]: a[q.id] || answer }));
    setChecked(c => ({ ...c, [q.id]: true }));
    stopAudio();
  }
  function go(next: number) { stopAudio(); setIndex(next); setTranscript(""); setSpeechNotice(""); setError(""); }

  return <form action={action} className="grid gap-4" onSubmit={e => { if (!allChecked) { e.preventDefault(); setError("Check a response for each scenario before viewing results."); } else stopAudio(); }}>
    <input type="hidden" name="practice_set" value={practiceSetId(questions)} />
    <input type="hidden" name="practice_hints" value={noHints ? "off" : "on"} />
    <Card>
      <h1 className="mb-3 font-display text-lg font-extrabold">How would you like to practice?</h1>
      <div className="practice-mode" role="group" aria-label="Practice mode">
        <button type="button" aria-pressed={mode === "text"} onClick={() => selectMode("text")}>Read &amp; Type</button>
        <button type="button" aria-pressed={mode === "voice"} onClick={() => selectMode("voice")}>Listen &amp; Speak</button>
      </div>
      {speechNotice && <p className="mt-3 text-xs text-ink-muted" role="status">{speechNotice}</p>}
      {!mode && <p className="mt-3 text-xs text-ink-muted">Choose voice or text to begin. You can switch at any time.</p>}
    </Card>

    {mode && !started && noHints && <Card title="Practice without hints">
      <p className="mb-4 text-sm">Five scenarios, with no strategy lesson or hints before you answer. You’ll still get feedback after each response.</p>
      <Button disabled={busy} className="w-full" onClick={() => void begin()}>Start five scenarios →</Button>
    </Card>}
    {mode && !started && !noHints && <Card title="A little learning before practice">
      <label className="field-label" htmlFor="strategy">Choose a strategy</label>
      <select id="strategy" value={focus} onChange={e => setFocus(e.target.value)} className="my-3 w-full rounded-control border border-line bg-surface px-3 py-3 text-sm">
        {strategies.map(s => <option key={s.id} value={s.id}>{s.domain} · {s.title}</option>)}
      </select>
      <div className="learning-box">
        <p className="font-bold text-accent">Learn the strategy first</p>
        <p><strong>What:</strong> {selected.what}</p><p><strong>Why:</strong> {selected.why}</p><p><strong>When:</strong> {selected.when}</p><p><strong>Example:</strong> {selected.example}</p>
        <details className="mt-3"><summary className="font-semibold text-accent">Another example</summary><p>In a calm moment, ask: “What helps you feel {selected.feeling.toLowerCase()} when we talk?” Listen to the answer, then discuss how you can use {selected.title.toLowerCase()} together.</p></details>
      </div>
      <p className="my-3 text-xs text-ink-muted">Start with your chosen strategy, then try four other conversations. Or use the current set from your material.</p>
      <div className="grid gap-2"><Button disabled={busy} onClick={() => void begin(focus)}>Start with this strategy →</Button><Button disabled={busy} variant="secondary" onClick={() => void begin("random")}>Try random scenarios</Button><Button disabled={busy} variant="quiet" onClick={() => void begin()}>Use the current five scenarios</Button></div>
    </Card>}

    {started && mode && <>
      {!usable ? <Card title="This scenario needs replacing">
        <p className="mb-4 text-sm">The generated question couldn’t be checked for a complete set of response choices. Replace this set with validated framework scenarios to continue; no score will be recorded for this set.</p>
        <Button data-scenario-recovery disabled={busy} onClick={() => void begin("random")}>Use validated framework scenarios →</Button>
      </Card> : <>
      <div className="flex items-center justify-between text-xs text-ink-muted"><span>Scenario {index + 1} of {questions.length}</span><span className="domain-chip">{strategy?.domain ?? "Practice"}</span></div>
      <progress className="scenario-progress" aria-label="Scenario progress" value={index + 1} max={questions.length}>{index + 1} of {questions.length}</progress>
      {!noHints && strategy && <details className="learning-box" key={"learn-" + q.id}><summary className="font-bold text-accent">Learn the strategy first</summary><div className="mt-3"><p><strong>What:</strong> {strategy.what}</p><p><strong>Why:</strong> {strategy.why}</p><p><strong>When:</strong> {strategy.when}</p><p><strong>Example:</strong> {strategy.example}</p></div></details>}
      {noHints && <p className="text-xs text-ink-muted">No-hints practice. Feedback is still available after you respond.</p>}
      <Card>
        <p className="mb-3 text-xs font-bold tracking-wide text-accent">READ THIS SCENARIO</p>
        <p data-scenario-prompt className="text-sm leading-relaxed">{q.prompt}</p>
        {mode === "voice" && <div className="mt-3 flex flex-wrap gap-2"><Button variant="secondary" onClick={readScenario}>{speaking ? "Stop reading" : "Read scenario aloud"}</Button><Button variant="secondary" onClick={startListening} disabled={checked[q.id]}>{listening ? "Stop listening" : "Speak a response"}</Button></div>}
        <fieldset data-question-type={q.type} disabled={checked[q.id]} className="mt-5 grid gap-2">
          <legend className="mb-3 text-sm font-bold">Which response fits best here?</legend>
          {Object.entries(q.choices ?? {}).map(([letter, text]) => <button type="button" className="choice" aria-pressed={answer === letter} key={letter} onClick={() => { setAnswers(a => ({ ...a, [q.id]: letter })); setError(""); }}>
            <span className="choice-letter">{letter}</span><span>{text}</span>
          </button>)}
        </fieldset>
        <label htmlFor="typed-answer" className="mt-4 block text-xs font-semibold">Your response (type A, B, C, or D)</label>
        <input id="typed-answer" autoComplete="off" value={answer} disabled={checked[q.id]} maxLength={1} onChange={e => { const value = e.target.value.toUpperCase(); if (!value || q.choices?.[value]) setAnswers(a => ({ ...a, [q.id]: value })); }} className="mt-1 h-11 w-full rounded-control border border-line px-3" />
        {transcript && <p className="mt-2 break-words text-xs text-ink-muted">Voice transcript: {transcript}</p>}
        {!noHints && q.hint && <div className="mt-4"><Button variant="quiet" onClick={() => setHints(h => ({ ...h, [q.id]: true }))}>Need a hint?</Button>{hints[q.id] && <p className="mt-2 rounded-control bg-warning-soft p-3 text-xs">{q.hint}</p>}</div>}
        {!checked[q.id] && <Button className="mt-4 w-full" disabled={!answer} onClick={checkAnswer}>Submit Answer →</Button>}
      </Card>
      {checked[q.id] && <section className={`rounded-card border p-4 text-sm ${right ? "border-success bg-success-soft" : "border-warning bg-warning-soft"}`} aria-live="polite">
        <h2 className="font-bold">{right ? "A connection-building choice" : "Not quite — here’s what happened"}</h2>
        <p className="mt-2">{strategy?.reasons[answer] ?? (right ? q.explanation : "Compare this response with the model answer and consider what your teen needs first.")}</p>
        <p className="mt-3 text-xs font-semibold">Simulated teen feeling: {right ? strategy?.feeling ?? "Heard" : "Still needs understanding"}</p>
        {!right && !noHints && <p className="mt-2 text-xs"><strong>Sharper hint:</strong> {strategy?.what ?? q.hint}</p>}
        <div className="mt-4 grid gap-2">
          {!right && <Button variant="secondary" className="retry-button" onClick={() => { setChecked(c => ({ ...c, [q.id]: false })); setAnswers(a => ({ ...a, [q.id]: "" })); }}>Try Again</Button>}
          {index < questions.length - 1 && <Button onClick={() => go(index + 1)}>Next scenario →</Button>}
        </div>
      </section>}
      <div className="flex items-center justify-between gap-2"><Button variant="quiet" disabled={index === 0} onClick={() => go(index - 1)}>← Previous</Button><span className="text-xs text-ink-muted">{Object.values(checked).filter(Boolean).length} of {questions.length} checked</span><Button variant="quiet" disabled={!checked[q.id] || index === questions.length - 1} onClick={() => go(index + 1)}>Next →</Button></div>
      {allChecked && <Finish disabled={!allChecked}>{submit}</Finish>}
      </>}
    </>}
    {questions.map(q => <div key={q.id} hidden>
      <input type="hidden" name={`q_${q.id}`} value={answers[q.id] || ""} />
      <input type="hidden" name={`first_${q.id}`} value={first[q.id] || ""} />
      <input type="hidden" name={`hint_${q.id}`} value={hints[q.id] ? "yes" : "no"} />
    </div>)}
    {error && <Notice tone="danger">{error}</Notice>}
  </form>;
}
