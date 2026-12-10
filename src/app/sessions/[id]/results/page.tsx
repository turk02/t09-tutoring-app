import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Button, ButtonLink, Card, PageShell, ResultBadge } from "@/components/ui";
import { getSession, listSessions } from "@/lib/store";
import { strategyForQuestion } from "@/features/framework";
import { features } from "@/features";
import { EvaluatingAnswers } from "./EvaluatingAnswers";
import { tryNewSet } from "./actions";
import { OpenPracticeResults } from "@/features/OpenPracticeResults";

export const metadata: Metadata = { title: "How did I do" };
export default function ResultsPage({ params }: PageProps<"/sessions/[id]/results">) {
  return <Suspense fallback={<PageShell title="Results"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Results id={id} />)}</Suspense>;
}
async function Results({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.practice.status !== "ready") redirect(`/sessions/${id}/practice`);
  const questions = [...session.practice.questions].sort((a, b) => a.position - b.position);
  const { results } = session;
  if (results.status !== "ready") return <PageShell title="Results"><EvaluatingAnswers sessionId={id} status={results.status} error={results.error} /></PageShell>;
  if (session.answers.__open_practice === "yes") return <OpenPracticeResults session={session} />;
  const byId = new Map(results.items.map(i => [i.question_id, i]));
  const right = questions.filter(q => byId.get(q.id)?.result === "right");
  const missed = questions.filter(q => byId.get(q.id)?.result !== "right");
  const improved = questions.filter(q => session.answers[`__first_${q.id}`] && session.answers[`__first_${q.id}`] !== q.answer && byId.get(q.id)?.result === "right").length;
  const hinted = questions.filter(q => session.answers[`__hint_${q.id}`] === "yes").length;
  const history = await listSessions();
  const previousSummary = history.filter(s => s.id !== id && s.status === "completed" && s.started_at < session.started_at).sort((a, b) => b.started_at.localeCompare(a.started_at))[0];
  const previousId = session.answers.__previous_session ?? previousSummary?.id;
  const previous = previousId ? await getSession(previousId) : null;
  const previousRight = previous?.results.items.filter(i => i.result === "right").length ?? 0;
  const nextDomains = [...new Set(missed.map(q => strategyForQuestion(q)?.domain).filter((d): d is NonNullable<typeof d> => !!d))];
  const feeling = right.length === questions.length ? "Heard" : right.length ? "More understood" : "Still needs understanding";
  return <PageShell>
    <div className="grid gap-4">
      <Card>
        <h1 className="text-center font-display text-xl font-extrabold">Results</h1>
        <div className="mt-4 grid justify-items-center gap-3" data-step="results-summary">
          <div className="score-ring">
            <svg viewBox="0 0 144 144" aria-hidden="true"><circle cx="72" cy="72" r="60" fill="none" stroke="#f5eadc" strokeWidth="9" /><circle cx="72" cy="72" r="60" fill="none" stroke="#f4a261" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(right.length / questions.length) * 377} 377`} transform="rotate(-90 72 72)" /></svg>
            <p className="font-display text-3xl font-extrabold text-accent">{right.length} <span className="text-xl font-semibold">/ {questions.length}</span></p>
          </div>
          <span className="feeling">Your teen feels: {feeling}</span>
          <p className="text-center text-xs text-ink-muted">A simulated response to this practice, not a prediction about your teen. Scores include any retries.</p>
        </div>
      </Card>
      <Card title="Here’s what you did well">
        <p className="text-sm leading-relaxed">{right.length ? `In Scenario ${right[0].position}, you chose a response that supports ${strategyForQuestion(right[0])?.domain.toLowerCase() ?? "connection"}. ${right[0].explanation}` : "You made time to practice. Review a response below, then try one small change. No communication strategy works perfectly in every conversation."}</p>
      </Card>
      <Card title="What improved since last time">
        <p className="text-sm">{previous ? `This set: ${right.length} of ${questions.length}; your previous completed set: ${previousRight} of ${previous.practice.questions.length}. Different scenarios may test different skills.` : "This is your first completed practice. A future session can be compared with this starting point."}</p>
        {previous && <Link className="mt-2 inline-block text-xs font-semibold text-accent underline" href={`/sessions/${previous.id}/results`}>View previous practice and reflection</Link>}
        <p className="mt-3 text-xs text-ink-muted">{improved ? `You revised ${improved} response${improved === 1 ? "" : "s"} toward a connection-building choice after feedback.` : "There are no recorded wrong-to-right revisions in this set."} {hinted} scenario{hinted === 1 ? "" : "s"} used a hint.</p>
      </Card>
      <Card title="Keep growing">
        <p className="text-sm">{missed.length ? "Revisit the strategies behind the responses that were tricky. Notice the need underneath your teen’s words before you respond." : "Try a new set without hints to practice recalling a strategy on your own."}</p>
        <div className="mt-3 flex flex-wrap gap-2">{(nextDomains.length ? nextDomains : ["Regulate", "Guide", "Empower"]).map(d => <span className="domain-chip" key={d}>{d}</span>)}</div>
      </Card>
      <Card title="Answer Review">
        <div className="grid divide-y divide-line">{questions.map(q => {
          const item = byId.get(q.id);
          const strategy = strategyForQuestion(q);
          const raw = item?.learner_answer || session.answers[q.id] || "";
          return <details key={q.id} className="py-3">
            <summary className="cursor-pointer text-sm"><span className="font-bold">Scenario {q.position}</span> <span className="text-ink-muted">· {strategy?.title ?? "Your response"}</span><span className="ml-2 inline-block"><ResultBadge result={item?.result ?? "skipped"} /></span></summary>
            <div className="mt-3 grid gap-2 text-xs"><p>{q.prompt}</p><p><strong>Your response:</strong> {q.choices?.[raw] ? `${raw}. ${q.choices[raw]}` : raw || "No response"}</p><p><strong>Model response:</strong> {q.choices?.[q.answer] ? `${q.answer}. ${q.choices[q.answer]}` : q.answer}</p><p><strong>Why:</strong> {strategy?.reasons[raw] ?? q.explanation}</p>{raw !== q.answer && <p>{q.explanation}</p>}</div>
          </details>;
        })}</div>
      </Card>
      {features.map(f => f.Results ? <f.Results key={f.id} session={session} /> : null)}
      <div className="grid gap-2">
        <form action={tryNewSet.bind(null, id, false)}><Button type="submit" size="lg" className="w-full">Practice Again ↻</Button></form>
        <form action={tryNewSet.bind(null, id, true)}><Button type="submit" variant="secondary" size="lg" className="w-full">Try without hints →</Button></form>
        <ButtonLink href="/sessions/new" variant="quiet">Choose new material</ButtonLink>
        <Link href="/" className="text-center text-xs text-ink-muted">Back to the beginning</Link>
      </div>
    </div>
  </PageShell>;
}
