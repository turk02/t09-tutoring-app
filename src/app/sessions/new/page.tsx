import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { getProfile } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { StrategyLearning } from "@/features/StrategyLearning";
import { useSample } from "./actions";
import { getLiveFramework } from "@/features/live-framework";
import { KnowledgeIntro } from "@/features/KnowledgeIntro";
export const metadata: Metadata = { title: "Knowledge" };
export default function NewSessionPage() {
  return <PageShell><Suspense fallback={<p>Opening Knowledge…</p>}><MaterialGate /></Suspense></PageShell>;
}
async function MaterialGate() {
  const profile = await getProfile();
  if (!profile) redirect("/onboard");
  const framework = await getLiveFramework();
  return <form action={useSample} className="grid gap-5">
      <KnowledgeIntro name={profile.learnerName}><Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot}><span data-step="use-sample">Start Practice →</span></Button></KnowledgeIntro>
      <FrameworkGuide framework={framework} />
      <StrategyLearning strategies={framework.snapshot?.strategies ?? []} />
      <footer className="knowledge-end"><div><h2>Make it your own.</h2><p className="text-sm text-ink-muted">Take one idea into your next conversation.</p></div><Button size="lg" type="submit" disabled={!framework.snapshot}>Start Practice →</Button></footer>
    </form>;
}
