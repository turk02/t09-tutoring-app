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
export const metadata: Metadata = { title: "Information" };
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return <Suspense fallback={<PageShell title="Information"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Material id={id} />)}</Suspense>;
}
async function Material({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  const framework = await getLiveFramework();
  return <PageShell title="Information"><div className="grid gap-5">
    <FrameworkGuide framework={framework} />
    <form action={startFrameworkPractice.bind(null, id)}><StrategyLearning strategies={framework.snapshot?.strategies ?? []} initialFocus={session.answers.__focus}>
      {session.material.status !== "ready" ? <ReadingMaterial sessionId={id} status={session.material.status} error={session.material.error} /> :
        <Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot} className="w-full">{session.answers.__practice_started ? "Resume Practice →" : "Start Practice →"}</Button>}
    </StrategyLearning></form>
  </div></PageShell>;
}
