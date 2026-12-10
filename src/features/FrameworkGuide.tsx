import type { FrameworkState } from "./framework";
import { DomainStrategies } from "./DomainStrategies";
import { FRAMEWORK_URL } from "./framework";

export function FrameworkGuide({ framework }: { framework: FrameworkState }) {
  const { snapshot, stale } = framework;
  return <section className="featured-framework rounded-card border-2 bg-surface p-4">
    <div className="mb-3 text-xs font-bold text-accent"><span className="featured-badge">Featured</span></div>
    <h2 className="font-display text-lg font-extrabold">Developmental Communication Framework</h2>
    <p className="mt-2 text-xs leading-relaxed text-ink-muted">Build connection in everyday conversations and difficult ones, while helping your teen develop values, virtues, and life skills.</p>
    {!snapshot ? <p role="status" className="mt-4 text-sm">Framework guidance is temporarily unavailable. Please try again later.</p> : <>
      <h3 className="mt-4 text-sm font-bold">Explore the 15 Strategies</h3>
      <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-accent">About the framework</summary><p className="mt-3 whitespace-pre-wrap leading-relaxed">{snapshot.introduction}</p></details>
      {stale && <p role="status" className="mt-2 text-xs text-ink-muted">The guide couldn’t refresh. You’re seeing the last successfully retrieved version.</p>}
      <DomainStrategies strategies={snapshot.strategies} domainIntroductions={snapshot.domainIntroductions} label="Explore the 15 Strategies" />
    </>}
    <a href={snapshot ? `https://docs.google.com/document/d/${snapshot.documentId}/edit` : FRAMEWORK_URL} target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs font-semibold text-accent underline underline-offset-2">Read the Complete Guide ↗</a>
  </section>;
}
