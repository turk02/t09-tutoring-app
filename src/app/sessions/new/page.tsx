import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Button, Card, PageShell } from "@/components/ui";
import { getProfile, listSessions } from "@/lib/store";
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
  const saved = await listSessions();
  return <div className="grid gap-5">
    <MaterialForm kinds={mission.material.kinds} />
    <form action={useSample}><Button variant="secondary" type="submit" data-step="use-sample" className="w-full">Use the sample</Button></form>
    <FrameworkGuide expand />
    <form action={useSample}><Button size="lg" type="submit" className="w-full">Continue with framework →</Button></form>
    <p className="text-xs text-ink-muted">Guided practice uses the supplied framework. Add your own notes or pages to keep them with a session.</p>
    {saved.length > 0 && <details className="border-t border-line pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-accent">Saved practices ({saved.length})</summary>
      <ul className="mt-3 grid gap-2">{saved.map(s => <li key={s.id}><Link className="block rounded-control bg-surface-muted p-3 text-sm" href={`/sessions/${s.id}/${s.status === "completed" ? "results" : "material"}`}>
        <span className="block font-semibold text-accent">{s.title || "Framework practice"}</span><span className="text-xs text-ink-muted">{s.status === "completed" ? "Review results and reflection" : "Resume unfinished practice"} · {new Date(s.started_at).toLocaleDateString("en-US")}</span>
      </Link></li>)}</ul>
    </details>}
  </div>;
}
