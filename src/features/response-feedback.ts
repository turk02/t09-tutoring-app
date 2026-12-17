export interface LegacyResponseFeedback {
  focus: string; evidence?: string; need: string; progress: string; revision: string; why: string;
  source: { title: string; url: string }; provider: "groq" | "openai";
  frameworkRevision: string; stale: boolean;
}

export interface ParentingResponseFeedback {
  version: "parenting-coach-v1"; text: string; provider: "groq" | "openai";
}
export type ResponseFeedback = ParentingResponseFeedback | LegacyResponseFeedback;

export function savedFeedback(answers: Record<string, string>, id: string): ResponseFeedback | null {
  try {
    const feedback = JSON.parse(answers[`__feedback_${id}`] ?? "null");
    if (!feedback || !["groq", "openai"].includes(feedback.provider)) return null;
    if (feedback.version === "parenting-coach-v1") return typeof feedback.text === "string" && feedback.text.trim() ? feedback : null;
    return typeof feedback.need === "string" && typeof feedback.progress === "string" ? feedback : null;
  } catch { return null; }
}
