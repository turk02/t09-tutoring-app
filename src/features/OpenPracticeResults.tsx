import { Button, ButtonLink, Card, PageShell } from "@/components/ui";
import type { Session } from "@/lib/store";
import { tryNewSet } from "@/app/sessions/[id]/results/actions";
import { Reflection } from "./Reflection";
import { conversationPrompt } from "./open-practice";
import { SavedRoundReflection } from "./SavedRoundReflection";
import { completedRoundTime } from "./round-history";

export function OpenPracticeResults({ session, rounds, externalAI }: { session: Session; rounds: Session[]; externalAI: boolean }) {
  return <PageShell><div className="grid gap-4">
    <Card><h1 className="text-center font-display text-xl font-extrabold">Results</h1><p className="mt-4 text-center text-sm">Your conversations and reflections are saved here, newest first.</p></Card>
    {rounds.map(round => <section key={round.id} data-round-id={round.id} className="grid gap-4 rounded-card border border-line p-3">
      <Card title="A moment to reflect">
        <p className="mb-4 text-xs text-ink-muted">Completed {new Date(completedRoundTime(round)).toLocaleString("en-US")}{round.id === session.id ? " · selected round" : ""}</p>
        <SavedRoundReflection sessionId={round.id} initialText={round.answers.__ai_reflection ?? ""} personalReflection={round.answers.__reflection ?? ""}
          provider={round.answers.__reflection_provider ?? ""} stale={round.answers.__reflection_framework_stale === "yes"} externalAI={externalAI} initialConsent={round.answers.__ai_consent === "yes"} />
      </Card>
      <details className="rounded-control bg-surface p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-accent">Review this conversation</summary>
        {round.answers.__custom_scenario && <p className="my-4 whitespace-pre-wrap"><strong>Your situation:</strong> {round.answers.__custom_scenario}</p>}
        {[...round.practice.questions].sort((a, b) => a.position - b.position).map(q => <div key={q.id} className="mt-4 grid gap-2 border-t border-line pt-3">
          <p>{round.answers.__custom_scenario ? conversationPrompt(q, true) : q.prompt}</p>
          <p className="whitespace-pre-wrap"><strong>Your words:</strong> {q.choices?.[round.answers[q.id]] ?? round.answers[q.id]}</p>
        </div>)}
      </details>
    </section>)}
    <Reflection sessionId={session.id} initialValue={session.answers.__reflection ?? ""} />
    <div className="grid gap-2"><form action={tryNewSet.bind(null, session.id, false)}><Button type="submit" size="lg" className="w-full">Practice Again ↻</Button></form><ButtonLink href="/sessions/new" variant="quiet">Explore Information</ButtonLink></div>
  </div></PageShell>;
}
