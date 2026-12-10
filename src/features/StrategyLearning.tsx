"use client";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui";
import { strategies } from "./framework";

/** The short lesson belongs directly below the framework, before practice. */
export function StrategyLearning({ initialFocus = "validate", confirmReplacement = false, children }: { initialFocus?: string; confirmReplacement?: boolean; children?: ReactNode }) {
  const [focus, setFocus] = useState(initialFocus);
  const selected = strategies.find(s => s.id === focus) ?? strategies[0];
  return <Card title="A Little Learning Before Practice">
    <label className="field-label" htmlFor="strategy">Choose a strategy</label>
    <select id="strategy" name="focus" value={selected.id} onChange={e => setFocus(e.target.value)} className="my-3 w-full rounded-control border border-line bg-surface px-3 py-3 text-sm">
      {strategies.map(s => <option key={s.id} value={s.id}>{s.domain} · {s.title}</option>)}
    </select>
    <div className="learning-box">
      <p><strong>What:</strong> {selected.what}</p><p><strong>Why:</strong> {selected.why}</p><p><strong>When:</strong> {selected.when}</p><p><strong>Example:</strong> {selected.example}</p>
    </div>
    <p className="my-4 text-xs leading-relaxed text-ink-muted">Connect first. Then help your teen explore values, virtues, and life skills through a conversation, not a lecture.</p>
    {confirmReplacement && selected.id !== initialFocus && <label className="mb-4 flex items-start gap-3 rounded-control border border-line bg-surface-muted p-3 text-sm">
      <input key={selected.id} type="checkbox" name="replace_confirmed" value="yes" required className="mt-1" />
      <span>Replace this practice and its saved responses with the new strategy. To keep your responses, choose the original strategy instead.</span>
    </label>}
    {children}
  </Card>;
}
