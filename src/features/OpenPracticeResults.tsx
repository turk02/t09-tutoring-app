import Link from "next/link";
import { Button, ButtonLink, Card, PageShell } from "@/components/ui";
import type { Session } from "@/lib/store";
import { tryNewSet } from "@/app/sessions/[id]/results/actions";
import { Reflection } from "./Reflection";
import { conversationPrompt } from "./open-practice";

export function OpenPracticeResults({ session }: { session: Session }) {
  const questions = [...session.practice.questions].sort((a, b) => a.position - b.position);
  const count = questions.filter(q => session.answers[q.id]?.trim()).length;
  return <PageShell><div className="grid gap-4">
    <Card>
      <h1 className="text-center font-display text-xl font-extrabold">Results</h1>
      <div className="mt-4 grid justify-items-center gap-3" data-step="results-summary">
        <div className="score-ring"><svg viewBox="0 0 144 144" aria-hidden="true"><circle cx="72" cy="72" r="60" fill="none" stroke="#f5eadc" strokeWidth="9" /><circle cx="72" cy="72" r="60" fill="none" stroke="#f4a261" strokeWidth="9" strokeLinecap="round" strokeDasharray="377 377" transform="rotate(-90 72 72)" /></svg><p className="font-display text-3xl font-extrabold text-accent">{count} <span className="text-xl font-semibold">/ {questions.length}</span></p></div>
        <span className="feeling">Responses practiced</span>
        <p className="text-center text-xs text-ink-muted">Your own words, not a multiple-choice score. Reflect on how they might land with your teen.</p>
      </div>
    </Card>
    <Card title="Here’s what you did well"><p className="text-sm leading-relaxed">You made time to pause and rehearse a conversation. Your responses are saved below so you can notice what supports connection and what you want to change.</p></Card>
    <Card title="What improved since last time"><p className="text-sm">Notice changes in your tone, curiosity, and willingness to listen—not a right-or-wrong score.</p>{session.answers.__previous_session && <Link className="mt-3 inline-block text-xs font-semibold text-accent underline" href={`/sessions/${session.answers.__previous_session}/results`}>View previous practice and reflection</Link>}</Card>
    <Card title="Keep growing"><ul className="grid gap-2 text-sm">{session.results.next_steps.map(step => <li key={step}>{step}</li>)}</ul></Card>
    <Card title="Conversation Review">
      {session.answers.__custom_scenario && <p className="mb-4 whitespace-pre-wrap text-sm"><strong>Your situation:</strong> {session.answers.__custom_scenario}</p>}
      <div className="grid divide-y divide-line">{questions.map(q => <details key={q.id} className="py-3"><summary className="cursor-pointer text-sm font-bold">{session.answers.__custom_scenario ? "Step" : "Scenario"} {q.position} · Your response</summary><div className="mt-3 grid gap-3 text-sm">
        <p>{session.answers.__custom_scenario ? conversationPrompt(q, true) : q.prompt}</p>
        <p className="whitespace-pre-wrap"><strong>Your words:</strong> {session.answers[q.id]}</p>
        <p className="text-xs text-ink-muted">{session.results.items.find(item => item.question_id === q.id)?.feedback}</p>
      </div></details>)}</div>
    </Card>
    <Reflection sessionId={session.id} initialValue={session.answers.__reflection ?? ""} />
    <div className="grid gap-2"><form action={tryNewSet.bind(null, session.id, false)}><Button type="submit" size="lg" className="w-full">Practice Again ↻</Button></form><ButtonLink href="/sessions/new" variant="quiet">Explore Information</ButtonLink><Link href="/" className="text-center text-xs text-ink-muted">Back to the beginning</Link></div>
  </div></PageShell>;
}
