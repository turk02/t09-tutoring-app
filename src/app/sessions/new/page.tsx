import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, PageShell } from "@/components/ui";
import { getProfile } from "@/lib/store";
import { mission } from "@mission";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { MaterialForm } from "./MaterialForm";
import { useSample } from "./actions";
export const metadata: Metadata = { title: "What I’m studying" };
export default function NewSessionPage() {
  return <PageShell><Card title="Your learning material"><Suspense fallback={<p>Loading…</p>}><MaterialGate /></Suspense></Card></PageShell>;
}
async function MaterialGate() {
  if (!(await getProfile())) redirect("/onboard");
  return <div className="grid gap-5">
    <MaterialForm kinds={mission.material.kinds} />
    <form action={useSample}><Button variant="secondary" type="submit" data-step="use-sample" className="w-full">Use the sample</Button></form>
    <FrameworkGuide expand />
    <form action={useSample}><Button size="lg" type="submit" className="w-full">Continue with framework →</Button></form>
    <p className="text-xs text-ink-muted">Guided practice uses the supplied framework. Add your own notes or pages to keep them with a session.</p>
  </div>;
}
