// LOCKED (core). The round's rules, owned by the wrapper: answers (first try is
// graded), score, combo, lives, game over, question order and the keyboard
// answer path. A game talks to it only through GameContext.
import type { AnswerResult, GameConfig, GameInstance, GameQuestion, GameState } from "./contract";
import { sound } from "./sound";

type Check = (questionId: string, choice: string) => Promise<{ correct: boolean; rightChoice: string; explanation: string | null } | null>;

export interface Snapshot {
  state: GameState;
  index: number;
  score: number;
  lives: number;
  combo: number;
  selected: number;
  tries: number;
  answers: Record<string, string>;
  toast: { text: string; kind: "right" | "wrong"; n: number } | null;
}

const FEEDBACK_MS = 900;
const AUTO_NEXT_MS = 2500;
const ACT_FALLBACK_MS = 4000;
const pick = (xs: string[]) => xs[Math.floor(Math.random() * xs.length)] ?? "";

export class GameController {
  snap: Snapshot;
  instance: GameInstance | null = null;
  private listeners = new Set<() => void>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private pending: Promise<AnswerResult> | null = null;
  private feedbackUntil = 0;

  constructor(readonly questions: GameQuestion[], readonly config: GameConfig, private check: Check) {
    this.snap = { state: "intro", index: 0, score: 0, lives: Math.max(1, config.lives), combo: 0, selected: -1, tries: 0, answers: {}, toast: null };
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  getSnapshot = () => this.snap;
  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((l) => l());
  }
  private later(ms: number, fn: () => void) {
    const t = setTimeout(() => (this.timers.delete(t), fn()), ms);
    this.timers.add(t);
  }
  get over() {
    return this.snap.state === "game-over" || this.snap.state === "finished";
  }
  current(): GameQuestion | null {
    return this.over || this.snap.state === "intro" ? null : (this.questions[this.snap.index] ?? null);
  }

  attach(instance: GameInstance) {
    this.instance = instance;
    const q = this.current();
    if (q) instance.showQuestion(q);
  }

  start() {
    if (this.snap.state !== "intro") return;
    sound.unlock();
    this.set({ state: "playing" });
    const q = this.current();
    if (q) this.instance?.showQuestion(q);
  }

  select(index: number) {
    const q = this.current();
    if (!q || index < 0 || index >= q.choices.length) return;
    this.set({ selected: index });
    this.instance?.select(index);
  }

  /** Enter / Space: the game's own action. If the game never reports a try, the wrapper records the selected choice. */
  act() {
    const q = this.current();
    if (!q) return;
    const tries = this.snap.tries;
    this.instance?.act();
    this.later(ACT_FALLBACK_MS, () => {
      const sel = this.snap.selected;
      if (this.snap.tries === tries && this.current()?.id === q.id && sel >= 0 && !this.pending) {
        console.warn("[game] act() did not call ctx.answer() — recording the selected choice. Fix the game so it answers.");
        void this.answer(q.id, q.choices[sel].key);
      }
    });
  }

  answer(questionId: string, choiceKey: string): Promise<AnswerResult> {
    if (this.pending) return this.pending;
    const q = this.questions.find((x) => x.id === questionId);
    if (!q || this.over || this.snap.state === "intro") {
      return Promise.resolve({ correct: false, rightChoice: "", firstTry: false, explanation: null });
    }
    const firstTry = !(questionId in this.snap.answers);
    if (firstTry) this.set({ answers: { ...this.snap.answers, [questionId]: choiceKey } });
    this.pending = this.check(questionId, choiceKey).then((r) => {
      this.pending = null;
      const result: AnswerResult = { correct: !!r?.correct, rightChoice: r?.rightChoice ?? "", firstTry, explanation: r?.explanation ?? null };
      this.apply(q, result);
      return result;
    });
    return this.pending;
  }

  private apply(q: GameQuestion, r: AnswerResult) {
    const n = this.snap.tries + 1;
    this.feedbackUntil = Date.now() + FEEDBACK_MS;
    if (r.correct) {
      const pts = this.config.points.right + this.snap.combo * this.config.points.comboBonus;
      sound.right();
      this.set({ state: "right", tries: n, score: this.snap.score + (r.firstTry ? pts : Math.floor(pts / 2)), combo: this.snap.combo + 1, toast: { text: pick(this.config.rightMessages), kind: "right", n } });
      const index = this.snap.index;
      this.later(AUTO_NEXT_MS, () => {
        if (!this.over && this.snap.index === index && this.questions[index]?.id === q.id) this.next();
      });
    } else {
      sound.wrong();
      const lives = this.snap.lives - 1;
      this.set({ state: "wrong", tries: n, lives, combo: 0, toast: { text: pick(this.config.wrongMessages), kind: "wrong", n } });
      if (lives <= 0) return this.gameOver();
    }
    this.later(FEEDBACK_MS, () => {
      if (this.snap.state === "right" || this.snap.state === "wrong") this.set({ state: "playing" });
    });
  }

  /** Ignored until the current question has had a try, so a doubled call can't skip one. */
  next() {
    if (this.over) return;
    const cur = this.questions[this.snap.index];
    if (cur && !(cur.id in this.snap.answers)) return;
    const index = this.snap.index + 1;
    if (index >= this.questions.length) return this.finish();
    const inFeedback = Date.now() < this.feedbackUntil;
    this.set({ index, selected: -1, ...(inFeedback ? {} : { state: "playing" as GameState }) });
    this.instance?.showQuestion(this.questions[index]);
  }

  loseLife() {
    if (this.over || this.snap.state === "intro") return;
    sound.lifeLost();
    const lives = this.snap.lives - 1;
    this.set({ lives, combo: 0 });
    if (lives <= 0) this.gameOver();
  }

  private gameOver() {
    this.later(FEEDBACK_MS, () => {
      sound.gameOver();
      this.set({ state: "game-over", toast: null });
    });
    this.feedbackUntil = Infinity;
    this.pending = Promise.resolve({ correct: false, rightChoice: "", firstTry: false, explanation: null });
  }

  finish() {
    if (this.over) return;
    this.later(this.snap.state === "right" ? 600 : 0, () => {
      sound.win();
      this.set({ state: "finished", toast: null });
    });
    this.pending = Promise.resolve({ correct: false, rightChoice: "", firstTry: false, explanation: null });
  }

  destroy() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.instance?.destroy?.();
    this.instance = null;
  }
}
