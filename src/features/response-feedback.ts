export interface ResponseFeedback {
  focus: string; evidence?: string; need: string; progress: string; revision: string; why: string;
  source: { title: string; url: string }; provider: "groq" | "openai";
  frameworkRevision: string; stale: boolean;
}

export function savedFeedback(answers: Record<string, string>, id: string): ResponseFeedback | null {
  try {
    const feedback = JSON.parse(answers[`__feedback_${id}`] ?? "null");
    return feedback && ["groq", "openai"].includes(feedback.provider) && typeof feedback.need === "string" && typeof feedback.progress === "string" ? feedback : null;
  } catch { return null; }
}
