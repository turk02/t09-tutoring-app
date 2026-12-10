/** Navigation and data contracts only. Teaching content comes from the private Doc. */
export const FRAMEWORK_DOCUMENT_ID = "1AtdKdS6_NxZjvmfSpoZqwloHfb_awNf_51vfRkDMuJk";
export const FRAMEWORK_URL = `https://docs.google.com/document/d/${FRAMEWORK_DOCUMENT_ID}/edit`;
export const domains = ["Understand", "Connect", "Regulate", "Guide", "Empower", "Develop"] as const;
export type Domain = (typeof domains)[number];
export interface Strategy { id: string; title: string; domain: Domain; text: string }
export interface FrameworkSnapshot {
  documentId: string; revision: string; fetchedAt: string; title: string;
  text: string; introduction: string; domainIntroductions: Partial<Record<Domain, string>>; strategies: Strategy[];
}
export interface FrameworkState { snapshot: FrameworkSnapshot | null; stale: boolean }

/** Neutral practice situations, not a second copy of the framework or model answers. */
const situations = [
  "Your teen is excited about a new interest and wants to tell you about it during an ordinary evening together.",
  "Your teen disagrees with an expectation at home and says you do not understand what matters to them.",
  "Your teen wants help thinking through a choice about how to spend their weekend.",
  "You and your teen are both frustrated after a misunderstanding about a shared responsibility.",
  "Your teen tells you about a small success and wonders what they might try next.",
];
export function frameworkQuestion(strategy: Strategy, index: number) {
  const offset = [...strategy.id].reduce((sum, character) => sum + character.codePointAt(0)!, 0);
  return {
    type: "scenario" as const, key_idea_id: `k${domains.indexOf(strategy.domain) + 1}`,
    prompt: `${situations[(offset + index) % situations.length]}\n\nPractice focus: ${strategy.title}`, choices: null,
    // The locked kit requires an answer string; it is never used to grade own words.
    answer: strategy.text, explanation: strategy.text, hint: strategy.text, position: index + 1,
  };
}
