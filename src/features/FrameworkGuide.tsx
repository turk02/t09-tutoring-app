import type { FrameworkState } from "./framework";

// Parent-facing overview copy; strategies and coaching still come from the live Doc.
const overview = [
  ["Understand", "See what’s behind the behavior."],
  ["Connect", "Build trust so they’ll tell you what’s really going on."],
  ["Regulate", "Know when to respond and when to pause."],
  ["Guide", "Set clear expectations and follow through."],
  ["Empower", "Give them real choices within clear limits."],
  ["Develop", "Use everyday moments to teach judgment and responsibility."],
] as const;

export function FrameworkGuide({ framework }: { framework: FrameworkState }) {
  const { snapshot, stale } = framework;
  return <section className="featured-framework rounded-card border-2 bg-surface p-4">
    <h2 className="font-display text-lg font-extrabold">Developmental Communication Framework</h2>
    <p className="mt-2 text-sm leading-relaxed text-ink-muted">These strategies have been pulled together into six clear domains to help you strengthen your relationship and prepare your teen for independence.</p>
    <dl className="mt-4 grid gap-3 text-sm leading-relaxed">
      {overview.map(([domain, description]) => <div key={domain}><dt className="inline font-bold">{domain}: </dt><dd className="inline">{description}</dd></div>)}
    </dl>
    {!snapshot && <p role="status" className="mt-4 text-sm">Framework guidance is temporarily unavailable. Please try again later.</p>}
    {snapshot && stale && <p role="status" className="mt-4 text-xs text-ink-muted">The guide couldn’t refresh. You’re seeing the last successfully retrieved version.</p>}
  </section>;
}
