import "server-only";

/** Free-tier Groq is preferred. Never silently fall through to a paid provider. */
export function coachingProvider(): "groq" | "openai" | "framework" {
  if (process.env.REFLECTION_AI_PROVIDER === "framework") return "framework";
  if (process.env.REFLECTION_AI_PROVIDER === "openai") return process.env.OPENAI_API_KEY ? "openai" : "framework";
  if (process.env.REFLECTION_AI_PROVIDER === "groq") return process.env.GROQ_API_KEY ? "groq" : "framework";
  if (process.env.GROQ_API_KEY) return "groq";
  return process.env.OPENAI_API_KEY ? "openai" : "framework";
}
export function usesExternalAI() { return coachingProvider() !== "framework"; }
