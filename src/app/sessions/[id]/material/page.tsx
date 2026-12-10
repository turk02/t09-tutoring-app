import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { getSession } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { StrategyLearning } from "@/features/StrategyLearning";
import { startFrameworkPractice } from "../practice/actions";
import { ReadingMaterial } from "./ReadingMaterial";
export const metadata: Metadata = { title: "Information" };
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return <Suspense fallback={<PageShell title="Information"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Material id={id} />)}</Suspense>;
}
async function Material({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  return <PageShell title="Information"><div className="grid gap-5">
    <FrameworkGuide expand />
    <form action={startFrameworkPractice.bind(null, id)}><StrategyLearning initialFocus={session.answers.__focus} confirmReplacement={!!session.answers.__custom_scenario || session.practice.questions.some(q => !!session.answers[q.id]?.trim())}>
      {session.material.status !== "ready" ? <ReadingMaterial sessionId={id} status={session.material.status} error={session.material.error} /> :
        <Button size="lg" type="submit" data-step="start-practice" className="w-full">Start Practice →</Button>}
    </StrategyLearning></form>
  </div></PageShell>;
}
