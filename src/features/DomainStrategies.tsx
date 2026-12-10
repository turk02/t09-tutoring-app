"use client";
import { useState } from "react";
import { domains, type Domain, type Strategy } from "./framework";

/** Both explorers share the same live data and show one domain, never a flat fifteen-item list. */
export function DomainStrategies({ strategies, label, initialFocus, selectable = false, domainIntroductions = {} }: {
  strategies: Strategy[]; label: string; initialFocus?: string; selectable?: boolean; domainIntroductions?: Partial<Record<Domain, string>>;
}) {
  const initial = strategies.find(s => s.id === initialFocus) ?? strategies[0];
  const [domain, setDomain] = useState<Domain | null>(selectable ? initial?.domain ?? null : null);
  const [focus, setFocus] = useState(initial?.id ?? "");
  const selected = strategies.find(s => s.id === focus);
  const visible = strategies.filter(s => s.domain === domain);
  function chooseDomain(next: Domain) {
    setDomain(next);
    if (selected?.domain !== next) setFocus(strategies.find(s => s.domain === next)?.id ?? "");
  }
  return <section aria-label={label} className="mt-4">
    <div className="flex flex-wrap gap-2" role="group" aria-label={`${label}: domains`}>
      {domains.map(d => <button key={d} type="button" className={`domain-chip cursor-pointer ${domain === d ? "ring-2 ring-accent" : ""}`} aria-pressed={domain === d} onClick={() => chooseDomain(d)}>{d}</button>)}
    </div>
    {!domain ? <p className="mt-3 text-xs text-ink-muted">Open a domain to explore its strategies.</p> : <div className="mt-4 grid gap-3">
      <h3 className="text-sm font-bold">{domain}</h3>
      {domainIntroductions[domain] && <p className="text-sm leading-relaxed">{domainIntroductions[domain]}</p>}
      {visible.map(strategy => <div key={strategy.id} className="rounded-control border border-line p-3">
        <button type="button" className="w-full text-left text-sm font-semibold text-accent" aria-expanded={focus === strategy.id} onClick={() => setFocus(strategy.id)}>{strategy.title}</button>
        {focus === strategy.id && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{strategy.text}</p>}
      </div>)}
      {!visible.length && <p className="text-sm">Guidance is temporarily unavailable.</p>}
    </div>}
    {selectable && <input type="hidden" name="focus" value={focus} />}
  </section>;
}
