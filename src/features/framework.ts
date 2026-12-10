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
  "You’re clearing the dinner table when your teen comes over, excited to show you a video they made. You still have things to finish, but this is a chance to take their new interest seriously. They hold out their phone and say, “Wait, look at this—I made it myself. Do you think I could get good at this?”",
  "It’s 10:25, and your teen just walked in. You agreed on 10, and they didn’t text. You’re relieved they’re home, but the missed agreement and not knowing where they were matter. They drop their keys on the counter and say, “Everyone else got to stay. Why are you making this a big deal?”",
  "It’s Friday afternoon, and your teen is deciding whether to spend their saved money on a day out with friends or keep saving for something they want. They sit beside you; it’s a chance to help them think through a choice without deciding for them. They say, “I really want to go, but I’ll have to start saving all over again. What should I do?”",
  "You’re both frustrated on Saturday morning. You expected the recycling to be out before the family leaves, but your teen thought it could wait until evening. You’re about to pick up the bags yourself; the shared responsibility still needs sorting out. Your teen says, “I said I’d do it. Why do you always act like I won’t?”",
  "On the walk home, your teen tells you they finally understood a difficult maths problem after asking for help. They sound proud but unsure whether to try the next challenge. This is a chance to notice their effort and help them take ownership of what comes next. They say, “I actually figured it out today. Do you think I should try the harder group?”",
];
export function frameworkQuestion(strategy: Strategy, index: number) {
  return {
    type: "scenario" as const, key_idea_id: `k${domains.indexOf(strategy.domain) + 1}`,
    prompt: `${situations[index % situations.length]}\n\nPractice focus: ${strategy.title}`, choices: null,
    // The locked kit requires an answer string; it is never used to grade own words.
    answer: strategy.text, explanation: strategy.text, hint: strategy.text, position: index + 1,
  };
}
