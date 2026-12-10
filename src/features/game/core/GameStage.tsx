"use client";
// LOCKED (core). The engine wrapper. Runs Phaser, writes each answer into a
// hidden q_<id> field of the practice form, mirrors the round on
// [data-game-state], owns the keyboard answer path (1..N picks, Enter/Space
// plays) and shows the intro, game-over and finished screens with the form's
// own "submit-answers" button. Grading, results and the AI jobs don't change.
import Phaser from "phaser";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, Notice } from "@/components/ui";
import type { ColorName, GameContext, GameQuestion, Theme } from "./contract";
import { checkGameAnswer } from "./actions";
import { GameController } from "./controller";
import { activeGame } from "./registry";
import { prefersReducedMotion, stageSize, type StageSize } from "./scale";
import { sound } from "./sound";

const SPEED = { easy: 0.75, normal: 1, hard: 1.3 } as const;

function readTheme(colors: Partial<Record<ColorName, string>> = {}): Theme {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  const css: Record<ColorName, string> = {
    background: colors.background ?? "#0a1428",
    primary: colors.primary ?? v("--accent", "#22d3ee"),
    secondary: colors.secondary ?? "#3b4a8c",
    right: colors.right ?? v("--success", "#4ade80"),
    wrong: colors.wrong ?? v("--danger", "#f87171"),
    text: colors.text ?? v("--ink", "#e8faff"),
  };
  const num = (c: string) => Phaser.Display.Color.ValueToColor(c).color;
  const color = Object.fromEntries(Object.entries(css).map(([k, c]) => [k, num(c)])) as Record<ColorName, number>;
  return { css, color, font: getComputedStyle(document.body).fontFamily || "system-ui, sans-serif" };
}

export default function GameStage({
  sessionId,
  questions,
  learnerName,
  problem,
  children,
}: {
  sessionId: string;
  questions: GameQuestion[];
  learnerName: string;
  problem: string | null;
  children: ReactNode;
}) {
  const { game, config, example } = useMemo(() => activeGame(), []);
  const [ctl] = useState(() => new GameController(questions, config, (qid, choice) => checkGameAnswer(sessionId, qid, choice)));
  const snap = useSyncExternalStore(ctl.subscribe, ctl.getSnapshot, ctl.getSnapshot);
  const muted = useSyncExternalStore(sound.subscribe, sound.isMuted, () => false);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<StageSize | null>(null);
  const registered = !game.template && !config.template;

  // Size once per orientation / big width change; small changes just scale the canvas.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const next = stageSize(el.clientWidth, window.innerHeight, window.devicePixelRatio);
      setSize((prev) => (prev && prev.portrait === next.portrait && Math.abs(prev.cssWidth - next.cssWidth) / prev.cssWidth < 0.25 ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start Phaser with one host scene that runs the team's game.
  useEffect(() => {
    const el = box.current;
    if (!el || !size || !registered || problem) return;
    const theme = readTheme(config.colors);
    const reducedMotion = prefersReducedMotion();
    const layout = { width: size.width, height: size.height, portrait: size.portrait, u: size.u };
    const ctx: GameContext = {
      questions,
      learnerName,
      config,
      theme,
      layout,
      reducedMotion,
      speed: SPEED[config.difficulty] ?? 1,
      get state() { return ctl.snap.state; },
      get score() { return ctl.snap.score; },
      get lives() { return ctl.snap.lives; },
      get combo() { return ctl.snap.combo; },
      get selected() { return ctl.snap.selected; },
      question: () => ctl.current(),
      answer: (id, key) => ctl.answer(id, key),
      next: () => ctl.next(),
      loseLife: () => ctl.loseLife(),
      finish: () => ctl.finish(),
    };
    class Host extends Phaser.Scene {
      constructor() {
        super("game");
      }
      create() {
        ctl.attach(game.create(this, ctx));
      }
      update(time: number, delta: number) {
        if (ctl.snap.state !== "game-over" && ctl.snap.state !== "finished") ctl.instance?.update?.(time, delta);
      }
    }
    const phaser = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width: size.width,
      height: size.height,
      backgroundColor: theme.css.background,
      banner: false,
      audio: { noAudio: true },
      fps: { target: 60 },
      physics: { default: "arcade", arcade: { gravity: { x: 0, y: ((game.gravity ?? 0) * size.u) / 10 } } },
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / size.dpr },
      input: { keyboard: true },
      scene: Host,
    });
    return () => {
      ctl.destroy();
      phaser.destroy(true);
    };
  }, [size, registered, problem, game, config, ctl, questions, learnerName]);

  // The keyboard answer path every game keeps.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      const s = ctl.snap.state;
      if ((e.key === "Enter" || e.key === " ") && t?.tagName === "BUTTON") return;
      if (s === "intro" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        ctl.start();
      } else if (s === "playing" || s === "right" || s === "wrong") {
        if (/^[1-9]$/.test(e.key)) {
          e.preventDefault();
          ctl.select(Number(e.key) - 1);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ctl.act();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ctl]);

  // Keep the whole game on screen once it starts.
  useEffect(() => {
    if (snap.state === "playing" && snap.tries === 0 && snap.index === 0) {
      box.current?.closest("[data-game-root]")?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [snap.state, snap.tries, snap.index]);

  const over = snap.state === "game-over" || snap.state === "finished";
  const q = over || snap.state === "intro" ? null : questions[snap.index];
  const answered = Object.keys(snap.answers).length;

  if (problem || !registered) {
    return (
      <div className="grid gap-4">
        <Notice tone="warning" title="The game can't start yet">
          {problem ?? "No team game is registered. Write src/features/game/team/TeamGame.ts and game.config.ts — see src/features/game/README.md."}
        </Notice>
        <div>{children}</div>
      </div>
    );
  }

  return (
    <div
      data-game-root
      data-game-state={snap.state}
      data-game-question-id={q?.id ?? ""}
      data-game-question-number={q?.number ?? ""}
      data-game-choices={JSON.stringify(q?.choices.map((c) => c.key) ?? [])}
      data-game-selected={snap.selected}
      data-game-tries={snap.tries}
      className="-mx-4 grid gap-2 sm:mx-0"
    >
      {example && <Notice tone="warning">Reference game “{example}” (preview only — a team never ships this).</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 font-display text-sm text-ink sm:px-0" aria-live="polite">
        <span>
          Question {Math.min(snap.index + 1, questions.length)} of {questions.length}
        </span>
        <span>Score {snap.score}</span>
        <span aria-label={`${snap.lives} lives`}>{"♥".repeat(Math.max(0, snap.lives)) || "—"}</span>
        {snap.combo > 1 && <span className="text-accent">Combo ×{snap.combo}</span>}
        <button type="button" onClick={(e) => { sound.setMuted(!muted); e.currentTarget.blur(); }} className="rounded-control border border-line px-2 py-0.5 text-xs" aria-pressed={muted}>
          {muted ? "Sound off" : "Sound on"}
        </button>
      </div>
      <p data-game-prompt className="min-h-12 px-4 text-lg font-semibold text-ink sm:px-0 sm:text-xl">
        {q?.prompt ?? ""}
      </p>
      <div className="relative overflow-hidden border-y border-line sm:rounded-card sm:border">
        <div ref={box} className="w-full [&_canvas]:block [&_canvas]:!h-auto [&_canvas]:!w-full" style={size ? { minHeight: size.cssHeight } : { minHeight: 320 }} />
        {snap.toast && (snap.state === "right" || snap.state === "wrong") && (
          <div
            key={snap.toast.n}
            role="status"
            className={`pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit rounded-control px-4 py-1.5 font-display font-semibold text-page ${snap.toast.kind === "right" ? "bg-success" : "bg-danger"}`}
          >
            {snap.toast.text}
          </div>
        )}
        {(snap.state === "intro" || over) && (
          <div className="absolute inset-0 grid place-items-center bg-page/85 p-4 text-center">
            <div className="grid max-w-md gap-3">
              {snap.state === "intro" ? (
                <>
                  <h2 className="font-display text-2xl font-semibold text-brand-ink">{config.title}</h2>
                  <p className="text-ink">Ready, {learnerName}?</p>
                  <ul className="grid gap-1 text-left text-sm text-ink">
                    {config.howToPlay.map((line) => (
                      <li key={line}>• {line}</li>
                    ))}
                  </ul>
                  {!!config.addedRules?.length && <p className="text-xs text-ink-muted">We added: {config.addedRules.join(" · ")}</p>}
                  <p className="text-xs text-ink-muted">Keyboard: number keys pick an answer, Enter or Space plays it.</p>
                  <div>
                    <Button size="lg" data-game-start onClick={() => ctl.start()}>
                      Start
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-semibold text-brand-ink">{snap.state === "game-over" ? "Game over" : "Round complete!"}</h2>
                  <p className="text-ink">{snap.state === "game-over" ? config.gameOverMessage : config.finishedMessage}</p>
                  <p className="text-ink-muted">
                    Score {snap.score} · {answered} of {questions.length} answered
                    {snap.state === "game-over" ? " — your answers so far still count." : ""}
                  </p>
                  <div>{children}</div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <ol className="sr-only" aria-label="Answer choices">
        {q?.choices.map((c) => (
          <li key={c.key}>
            Press {c.index + 1}: {c.label}
          </li>
        ))}
      </ol>
      {questions.map((x) => (
        <input key={x.id} type="hidden" name={`q_${x.id}`} value={snap.answers[x.id] ?? ""} />
      ))}
    </div>
  );
}
