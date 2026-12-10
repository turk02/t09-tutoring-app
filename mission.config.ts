// Your mission, in one file. This is the first place to personalize: who the
// app is for, what they're learning, what the practice looks like, and which
// features (src/features/) are turned on. Nothing here needs a restart beyond
// the usual dev-server reload.

export type Level = "beginner" | "intermediate" | "advanced";
export type QuestionType = "multiple_choice" | "fill_in" | "short_answer" | "scenario" | "flashcard";
export type MaterialKind = "text" | "photo" | "pdf";
export type FeedbackTone = "encouraging" | "direct" | "playful";
/** "quiz": the question form. "game": the team's game from src/features/game/team/ (multiple choice only). */
export type PracticeMode = "quiz" | "game";

export interface MissionConfig {
  appName: string;
  tagline: string;
  learner: { name: string; persona: string; goal: string }; // screen 1
  topic: string;
  level: Level; // screen 1
  material: { kinds: MaterialKind[]; prompt: string; examples: string }; // screen 2
  practice: { questionTypes: QuestionType[]; count: number; mode?: PracticeMode }; // screen 3
  feedback: { tone: FeedbackTone }; // screen 4
  features: string[]; // ids from src/features
  theme: { accent: string; headingFont?: string };
}

export const mission: MissionConfig = {
  appName: "Speaking Teen: A Parent’s Guide",
  tagline: "Connect and grow with your teen.",
  learner: {
    name: "Sam",
    persona: "a parent of a teenager who wants to communicate with care",
    goal: "I want to strengthen our bond and pass on values that matter",
  },
  topic: "Communication strategies with my teenager",
  level: "intermediate",
  material: {
    kinds: ["text"],
    prompt: "Paste notes or a link",
    examples: "Add a situation or notes you’d like to explore with your teenager…",
  },
  practice: {
    questionTypes: ["scenario"],
    count: 5,
    mode: "quiz", // "game" turns screen 3 into the team's game: see src/features/game/README.md
  },
  feedback: { tone: "encouraging" },
  features: ["speaking-teen"],
  theme: { accent: "#2d6a4f" },
};
