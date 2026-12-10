import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Card, PageShell, TextField } from "@/components/ui";
import { mission } from "@mission";
import { getProfile } from "@/lib/store";
import { saveOnboarding } from "./actions";
export const metadata: Metadata = { title: "Get to know me" };
export default function OnboardPage() {
  return <PageShell><Card><h1 className="mb-5 font-display text-lg font-extrabold">Tell us about yourself</h1><Suspense fallback={<p>Loading…</p>}><OnboardForm /></Suspense></Card></PageShell>;
}
async function OnboardForm() {
  const profile = await getProfile();
  return <form action={saveOnboarding} className="grid gap-5">
    {process.env.STORE_BACKEND === "blob" && <p className="rounded-control bg-surface-muted p-3 text-xs text-ink-muted">Shared practice space: saved profiles, practices, and reflections are visible to everyone using this app. Please use sample details.</p>}
    <TextField label="Your name" name="name" required maxLength={40} defaultValue={profile?.learnerName ?? mission.learner.name} autoComplete="given-name" />
    <input type="hidden" name="persona" value={profile?.persona ?? mission.learner.persona} />
    <TextField label="What you want to learn" name="topic" maxLength={120} defaultValue={profile?.topic ?? mission.topic} />
    <div className="grid gap-2">
      <label htmlFor="goal" className="field-label">Why this matters to you</label>
      <textarea id="goal" name="goal" maxLength={200} rows={3} defaultValue={profile?.goal ?? mission.learner.goal} className="rounded-control border border-line bg-surface-muted px-4 py-3 text-sm" />
    </div>
    <fieldset><legend className="field-label mb-2">Your experience level</legend><div className="flex gap-2">
      {["beginner", "intermediate", "advanced"].map((level) => <label key={level} className="flex-1 cursor-pointer rounded-full border border-accent px-1 py-2.5 text-center text-xs font-semibold text-accent has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
        <input className="sr-only" type="radio" name="level" value={level} defaultChecked={(profile?.level ?? mission.level) === level} /><span>{level[0].toUpperCase() + level.slice(1)}</span>
      </label>)}
    </div></fieldset>
    <p className="text-center text-xs text-ink-muted">Every conversation is a chance to connect. <span aria-hidden="true">💚</span></p>
    <Button type="submit" size="lg" data-step="save-profile">Save &amp; Continue →</Button>
  </form>;
}
