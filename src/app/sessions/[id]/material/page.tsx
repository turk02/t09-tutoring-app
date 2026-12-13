import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { getSession } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { StrategyLearning } from "@/features/StrategyLearning";
import { startFrameworkPractice } from "../practice/actions";
import { ReadingMaterial } from "./ReadingMaterial";
import { getLiveFramework } from "@/features/live-framework";
import { KnowledgeIntro } from "@/features/KnowledgeIntro";
export const metadata: Metadata = { title: "Knowledge" };
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return <Suspense fallback={<PageShell title="Knowledge"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Material id={id} />)}</Suspense>;
}
async function Material({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  const framework = await getLiveFramework();
  return <PageShell><form action={startFrameworkPractice.bind(null, id)} className="grid gap-5">
    <KnowledgeIntro>
      {session.material.status !== "ready" ? <ReadingMaterial sessionId={id} status={session.material.status} error={session.material.error} /> :
        <Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot}>{session.answers.__practice_started ? "Resume Practice →" : "Start Practice →"}</Button>}
    </KnowledgeIntro>
    <FrameworkGuide framework={framework} />
    <StrategyLearning strategies={framework.snapshot?.strategies ?? []} initialFocus={session.answers.__focus} />
    {session.material.status === "ready" && <footer className="knowledge-end"><div><h2>Make it your own.</h2><p className="text-sm text-ink-muted">Take one idea into your next conversation.</p></div><Button size="lg" type="submit" disabled={!framework.snapshot}>Start Practice →</Button></footer>}
  </form></PageShell>;
}
