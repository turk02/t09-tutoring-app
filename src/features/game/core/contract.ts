// LOCKED (core). The game contract: what a team's game gets and what it must
// give back. The wrapper (GameStage.tsx) owns answers, score, lives, the
// keyboard answer path and the end screens, so a game can't break grading.
import type Phaser from "phaser";

/** intro → playing ⇄ right | wrong → finished | game-over. Mirrored on [data-game-state]. */
export type GameState = "intro" | "playing" | "right" | "wrong" | "game-over" | "finished";

export interface GameChoice {
  /** The answer letter the grader uses ("A", "B", ...). */
  key: string;
  /** The text the learner sees. */
  label: string;
  /** 0-based position; keyboard key `index + 1` picks it. */
  index: number;
}

/** A multiple-choice question without its answer: the answer comes back only after a try. */
export interface GameQuestion {
  id: string;
  /** 1-based position in the round. */
  number: number;
  prompt: string;
  choices: GameChoice[];
}

export interface AnswerResult {
  correct: boolean;
  /** The right choice's key, revealed after the try. */
  rightChoice: string;
  /** True when this was the learner's first try at the question (the one that's graded). */
  firstTry: boolean;
  explanation: string | null;
}

export type ColorName = "background" | "primary" | "secondary" | "right" | "wrong" | "text";

/** The team's game.config.ts: words and numbers from the stickies, no code. */
export interface GameConfig {
  /** Only the starter's template sets this. Remove it when you write your game. */
  template?: boolean;
  title: string;
  /** "How to play" lines on the intro screen, copied from the stickies. */
  howToPlay: string[];
  /** One is picked at random after each right / wrong try. */
  rightMessages: string[];
  wrongMessages: string[];
  gameOverMessage: string;
  finishedMessage: string;
  /** Each wrong try (or ctx.loseLife()) costs one; 0 ends the round on the game-over screen. */
  lives: number;
  /** Points for a right answer, plus comboBonus × the current streak. A right retry earns half. */
  points: { right: number; comboBonus: number };
  /** Read in your game through ctx.speed (easy 0.75, normal 1, hard 1.3). */
  difficulty: "easy" | "normal" | "hard";
  /** Any CSS colors; missing ones come from the app theme. */
  colors?: Partial<Record<ColorName, string>>;
  /** Rules Devin added that the stickies didn't say (shown on the intro under "We added"). */
  addedRules?: string[];
}

export interface Layout {
  /** Game size in game pixels. Place things relative to these. */
  width: number;
  height: number;
  /** Taller than wide (a phone held upright). */
  portrait: boolean;
  /** 1% of the shorter side: size text and objects with it (e.g. 6 * u). */
  u: number;
}

export interface Theme {
  /** Phaser colors (numbers), e.g. scene.add.circle(x, y, r, ctx.theme.color.primary). */
  color: Record<ColorName, number>;
  /** The same colors as CSS strings, e.g. for text: { color: ctx.theme.css.text }. */
  css: Record<ColorName, string>;
  font: string;
}

/** What a game gets. Everything a game needs to know about the round is here. */
export interface GameContext {
  readonly questions: readonly GameQuestion[];
  readonly learnerName: string;
  readonly config: GameConfig;
  readonly theme: Theme;
  readonly layout: Layout;
  readonly reducedMotion: boolean;
  /** Speed multiplier from config.difficulty: 0.75, 1 or 1.3. */
  readonly speed: number;
  readonly state: GameState;
  readonly score: number;
  readonly lives: number;
  readonly combo: number;
  /** The choice index picked with the keyboard (number keys), or -1. */
  readonly selected: number;
  /** The question being played, or null when the round is over. */
  question(): GameQuestion | null;
  /**
   * Report a try. Resolves with right/wrong so the game can react. The first
   * try per question is what's graded; later tries only give feedback. A
   * wrong try costs a life. (onAnswer in the brief.)
   */
  answer(questionId: string, choiceKey: string): Promise<AnswerResult>;
  /** Move to the next question (your showQuestion is called), or finish after the last. Ignored until the current question has had a try. If you don't call it within 2.5 s of a right answer, the wrapper does. */
  next(): void;
  /** Cost a life for something in the game world (e.g. a missed catch). */
  loseLife(): void;
  /** End the round early on the finished screen. (onFinish in the brief.) */
  finish(): void;
}

/** What a game gives back from create(). */
export interface GameInstance {
  /** Show this question in the world (place the answer targets). Called at start and after each next(). */
  showQuestion(question: GameQuestion): void;
  /** Keyboard path: number key N calls select(N - 1). Highlight / aim / steer at that choice. */
  select(choiceIndex: number): void;
  /** Keyboard path: Enter or Space. Play your action (kick, shoot, move, catch...) toward the selected choice, then call ctx.answer. */
  act(): void;
  /** Every frame (aim for 60 fps). delta is in ms. */
  update?(time: number, delta: number): void;
  destroy?(): void;
}

export interface GameDefinition {
  id: string;
  /** Only the starter's template sets this. */
  template?: boolean;
  /** Arcade physics gravity (pixels/s², downward). Default 0. Scaled by layout.u / 10. */
  gravity?: number;
  /** Build your world in the given Phaser scene and return the GameInstance. */
  create(scene: Phaser.Scene, ctx: GameContext): GameInstance;
}

export const defineGame = (game: GameDefinition): GameDefinition => game;
export const defineGameConfig = (config: GameConfig): GameConfig => config;
