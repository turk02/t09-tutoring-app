import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { getProfile } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { StrategyLearning } from "@/features/StrategyLearning";
import { useSample } from "./actions";
import { getLiveFramework } from "@/features/live-framework";
export const metadata: Metadata = { title: "Knowledge" };
export default function NewSessionPage() {
  return <PageShell title="Knowledge"><Suspense fallback={<p>Loading…</p>}><MaterialGate /></Suspense></PageShell>;
}
async function MaterialGate() {
  const profile = await getProfile();
  if (!profile) redirect("/onboard");
  const framework = await getLiveFramework();
  return <div className="grid gap-5">
    <p className="text-sm">{profile.learnerName ? `${profile.learnerName}, explore` : "Explore"} new ways to connect and grow with your teen.</p>
    <form action={useSample} className="grid gap-5">
      <Button size="lg" type="submit" data-step="start-practice" disabled={!framework.snapshot} className="w-full"><span data-step="use-sample">Start Practice →</span></Button>
      <FrameworkGuide framework={framework} />
      <StrategyLearning strategies={framework.snapshot?.strategies ?? []} />
      <Button size="lg" type="submit" disabled={!framework.snapshot} className="w-full">Start Practice →</Button>
    </form>
  </div>;
}
