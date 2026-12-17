import type { FrameworkSnapshot, Strategy } from "./framework";

const ignored = new Set(["that", "this", "with", "your", "teen", "they", "their", "what", "when", "have", "from", "them", "about", "would", "there", "were", "will", "then", "into", "need", "than", "before", "after", "more", "time", "conversation", "practice"]);
const words = (text: string) => [...new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !ignored.has(w)))];

/** Deterministic source selection, never an invented AI response or cached model answer. */
export function matchingStrategy(framework: FrameworkSnapshot, situation: string): Strategy {
  const context = words(situation);
  const indexed = framework.strategies.map(s => ({ strategy: s, words: new Set(words(`${s.title} ${s.text}`)) }));
  return indexed.map(entry => ({ strategy: entry.strategy, score: context.reduce((score, w) => score + (entry.words.has(w) ? 1 / indexed.filter(other => other.words.has(w)).length : 0), 0) })).sort((a, b) => b.score - a.score)[0].strategy;
}

export function frameworkNextStep(framework: FrameworkSnapshot, situation: string) {
  const strategy = matchingStrategy(framework, situation);
  const what = strategy.text.match(/(?:^|\n)What(?: it is)?:\s*([^\n]+)/i)?.[1] ?? strategy.text.split("\n\n")[0];
  const why = strategy.text.match(/(?:^|\n)Why(?: it matters)?:\s*([^\n]+)/i)?.[1] ?? strategy.text;
  const firstSentence = (text: string) => text.match(/^[\s\S]*?[.!?](?:\s|$)/)?.[0].trim() ?? text;
  return { step: firstSentence(what), why: firstSentence(why), strategy: strategy.title };
}
