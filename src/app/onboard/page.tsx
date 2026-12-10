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
    <p className="rounded-control bg-surface-muted p-3 text-sm text-accent">Connect and grow with your teen.</p>
    <TextField label="Your name" name="name" maxLength={40} defaultValue={profile?.learnerName ?? ""} autoComplete="given-name" />
    <input type="hidden" name="persona" value={profile?.persona ?? mission.learner.persona} />
    <input type="hidden" name="topic" value={profile?.topic ?? mission.topic} />
    <div className="grid gap-2">
      <label htmlFor="goal" className="field-label">What are your goals?</label>
      <span className="text-xs text-ink-muted">Optional</span>
      <textarea id="goal" name="goal" maxLength={200} rows={3} defaultValue={profile?.goal ?? ""} className="rounded-control border border-line bg-surface-muted px-4 py-3 text-sm" />
    </div>
    <fieldset><legend className="field-label mb-2">Your experience level</legend><div className="flex gap-2">
      {["beginner", "intermediate", "advanced"].map((level) => <label key={level} className="flex-1 cursor-pointer rounded-full border border-accent px-1 py-2.5 text-center text-xs font-semibold text-accent has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
        <input className="sr-only" type="radio" name="level" value={level} defaultChecked={(profile?.level ?? mission.level) === level} /><span>{level[0].toUpperCase() + level.slice(1)}</span>
      </label>)}
    </div></fieldset>
    <p className="text-center text-xs text-ink-muted">Every conversation is a chance to connect.</p>
    <Button type="submit" size="lg" data-step="save-profile">Save &amp; Continue →</Button>
  </form>;
}
