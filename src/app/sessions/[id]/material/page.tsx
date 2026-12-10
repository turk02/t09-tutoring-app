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
export const metadata: Metadata = { title: "Knowledge" };
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return <Suspense fallback={<PageShell title="Knowledge"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Material id={id} />)}</Suspense>;
}
async function Material({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  const framework = await getLiveFramework();
  return <PageShell title="Knowledge"><form action={startFrameworkPractice.bind(null, id)} className="grid gap-5">
      {session.material.status !== "ready" ? <ReadingMaterial sessionId={id} status={session.material.status} error={session.material.error} /> :
        <Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot} className="w-full">{session.answers.__practice_started ? "Resume Practice →" : "Start Practice →"}</Button>}
    <FrameworkGuide framework={framework} />
    <StrategyLearning strategies={framework.snapshot?.strategies ?? []} initialFocus={session.answers.__focus} />
    {session.material.status === "ready" && <Button size="lg" type="submit" disabled={!framework.snapshot} className="w-full">Start Practice →</Button>}
  </form></PageShell>;
}
