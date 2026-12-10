import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Button, PageShell } from "@/components/ui";
import { getProfile, listSessions } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { StrategyLearning } from "@/features/StrategyLearning";
import { useSample } from "./actions";
import { getLiveFramework } from "@/features/live-framework";
export const metadata: Metadata = { title: "Information" };
export default function NewSessionPage() {
  return <PageShell title="Information"><Suspense fallback={<p>Loading…</p>}><MaterialGate /></Suspense></PageShell>;
}
async function MaterialGate() {
  const profile = await getProfile();
  if (!profile) redirect("/onboard");
  const framework = await getLiveFramework();
  const saved = await listSessions();
  return <div className="grid gap-5">
    <p className="text-sm">{profile.learnerName ? `${profile.learnerName}, explore` : "Explore"} new ways to connect and grow with your teen.</p>
    <form action={useSample} className="grid gap-5">
      <Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot} className="w-full"><span data-step="use-sample">Start Practice →</span></Button>
      <FrameworkGuide framework={framework} />
      <StrategyLearning strategies={framework.snapshot?.strategies ?? []} />
    </form>
    {saved.length > 0 && <details className="border-t border-line pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-accent">Saved practices ({saved.length})</summary>
      <ul className="mt-3 grid gap-2">{saved.map(s => <li key={s.id}><Link className="block rounded-control bg-surface-muted p-3 text-sm" href={`/sessions/${s.id}/${s.status === "completed" ? "results" : "practice"}`}>
        <span className="block font-semibold text-accent">{s.title || "Framework practice"}</span><span className="text-xs text-ink-muted">{s.status === "completed" ? "Review results and reflection" : "Resume unfinished practice"} · {new Date(s.started_at).toLocaleDateString("en-US")}</span>
      </Link></li>)}</ul>
    </details>}
  </div>;
}
