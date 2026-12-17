import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Card, PageShell, TextField } from "@/components/ui";
import { mission } from "@mission";
import { getProfile } from "@/lib/store";
import { saveOnboarding } from "./actions";
import { EverydayIllustration } from "@/features/EverydayIllustration";
export const metadata: Metadata = { title: "Get to know me" };
export default function OnboardPage() {
  return <PageShell><div className="welcome-layout"><section className="welcome-story"><p className="eyebrow">Small moments. Lasting connection.</p><h1>There’s a conversation<br className="desktop-break" /> worth having.</h1><p className="editorial-intro">Connect and grow with your teen.</p><p className="welcome-description">Practice listening, holding clear expectations, and helping your teen find their way. Start with the everyday moments.</p><Button type="submit" form="onboard-profile" size="lg" className="mt-6">Start Practice →</Button><EverydayIllustration /></section><Card className="welcome-form"><h2 className="mb-2 font-display text-2xl">Make yourself at home.</h2><p className="mb-6 text-sm text-ink-muted">A little about you, if you’d like.</p><Suspense fallback={<p>Loading…</p>}><OnboardForm /></Suspense></Card></div></PageShell>;
}
async function OnboardForm() {
  const profile = await getProfile();
  return <form id="onboard-profile" action={saveOnboarding} autoComplete="off" className="grid gap-5">
    <TextField label="Your name" name="name" maxLength={40} defaultValue="" autoComplete="off" />
    <input type="hidden" name="persona" value={profile?.persona ?? mission.learner.persona} />
    <input type="hidden" name="topic" value={profile?.topic ?? mission.topic} />
    <div className="grid gap-2">
      <label htmlFor="goal" className="field-label">What are your goals?</label>
      <span className="text-xs text-ink-muted">Optional</span>
      <textarea id="goal" name="goal" maxLength={200} rows={3} defaultValue="" autoComplete="off" className="rounded-control border border-line bg-surface-muted px-4 py-3 text-sm" />
    </div>
    <fieldset><legend className="field-label mb-2">Your experience level</legend><div className="flex gap-2">
      {["beginner", "intermediate", "advanced"].map((level) => <label key={level} className="flex-1 cursor-pointer rounded-full border border-accent px-1 py-2.5 text-center text-xs font-semibold text-accent has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
        <input className="sr-only" type="radio" name="level" value={level} /><span>{level[0].toUpperCase() + level.slice(1)}</span>
      </label>)}
    </div></fieldset>
    <p className="text-center text-xs text-ink-muted">Every conversation is a chance to connect.</p>
    <Button type="submit" size="lg" variant="secondary" data-step="save-profile">Save &amp; Continue →</Button>
    <p className="text-center text-xs text-ink-muted">First, a little Knowledge. Then, a conversation.</p>
  </form>;
}
