import { Button, ButtonLink, Card, PageShell } from "@/components/ui";
import type { Session } from "@/lib/store";
import { tryNewSet } from "@/app/sessions/[id]/results/actions";
import { Reflection } from "./Reflection";
import { conversationPrompt } from "./open-practice";
import { SavedRoundReflection } from "./SavedRoundReflection";
import { completedRoundTime } from "./round-history";
import { Suspense } from "react";
import { RecentRounds } from "./RecentRounds";
import { AfterPracticeSuggestions } from "./AfterPracticeSuggestions";

export function OpenPracticeResults({ session, externalAI }: { session: Session; externalAI: boolean }) {
  const round = session;
  return <PageShell><div className="journal-layout"><div className="grid gap-6">
    <header className="journal-header"><p className="eyebrow">Results · Your practice journal</p><h1>A little time, well spent.</h1><p className="editorial-intro">A moment to look back. Something to take forward.</p></header>
    <section data-round-id={round.id} className="journal-entry grid gap-6">
      <Card title="A moment to reflect">
        <p className="mb-4 text-xs text-ink-muted">Completed {new Date(completedRoundTime(round)).toLocaleString("en-US")}{round.id === session.id ? " · selected round" : ""}</p>
        <SavedRoundReflection sessionId={round.id} initialText={round.answers.__ai_reflection ?? ""} personalReflection={round.answers.__reflection ?? ""}
          provider={round.answers.__reflection_provider ?? ""} stale={round.answers.__reflection_framework_stale === "yes"} externalAI={externalAI} />
      </Card>
      <details className="border-t border-line pt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-accent">Review this conversation</summary>
        {round.answers.__custom_scenario && <p className="my-4 whitespace-pre-wrap"><strong>Your situation:</strong> {round.answers.__custom_scenario}</p>}
        {[...round.practice.questions].sort((a, b) => a.position - b.position).map(q => <div key={q.id} className="mt-4 grid gap-2 border-t border-line pt-3">
          <p>{round.answers.__custom_scenario ? conversationPrompt(q, true) : q.prompt}</p>
          <p className="whitespace-pre-wrap"><strong>Your words:</strong> {q.choices?.[round.answers[q.id]] ?? round.answers[q.id]}</p>
        </div>)}
      </details>
    </section>
    <AfterPracticeSuggestions key={round.id} sessionId={round.id} externalAI={externalAI} initialText={round.answers.__ai_suggestions} initialProvider={round.answers.__suggestions_provider} initialQuestion={round.answers.__suggestions_question} />
    <Reflection sessionId={session.id} initialValue={session.answers.__reflection ?? ""} />
    <div className="grid gap-2"><form action={tryNewSet.bind(null, session.id, false)}><Button type="submit" size="lg" className="w-full">Practice Again ↻</Button></form><ButtonLink href="/sessions/new" variant="quiet">Explore Knowledge</ButtonLink></div>
  </div><Suspense fallback={<aside className="journal-sidebar"><h2>Recent rounds</h2><p>Opening your journal…</p></aside>}><RecentRounds selectedId={session.id} /></Suspense></div></PageShell>;
}
