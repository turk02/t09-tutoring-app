import { FRAMEWORK_URL, domains, strategies } from "./framework";
export function FrameworkGuide({ expand = false }: { expand?: boolean }) {
  return <section className="featured-framework rounded-card border-2 bg-surface p-4">
    <div className="mb-3 flex items-center justify-between text-xs font-bold text-accent"><span className="featured-badge">★ Featured</span><span>Selected ✓</span></div>
    <h2 className="font-display text-lg font-extrabold">Developmental Communication Framework</h2>
    <p className="mt-2 text-xs leading-relaxed text-ink-muted">15 strategies across 6 domains: Understand, Connect, Regulate, Guide, Empower, and Develop. Each strategy includes: what it is, why it matters, and when to use it.</p>
    <div className="mt-4 flex flex-wrap gap-2">{domains.map(d => <span className="domain-chip" key={d}>{d}</span>)}</div>
    <a href={FRAMEWORK_URL} target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs font-semibold text-accent underline underline-offset-2">Read the complete guide ↗</a>
    {expand && <details className="mt-4 text-sm"><summary className="font-bold text-accent">Explore all 15 strategies</summary><div className="mt-3 grid gap-2">{strategies.map(s => <details key={s.id} className="rounded-control bg-surface p-3"><summary className="font-semibold">{s.domain} · {s.title}</summary><div className="mt-2 grid gap-2 text-xs"><p><strong>What:</strong> {s.what}</p><p><strong>Why:</strong> {s.why}</p><p><strong>When:</strong> {s.when}</p><p><strong>Example:</strong> {s.example}</p></div></details>)}</div></details>}
  </section>;
}
