# Practice as a game

Screen 3 can be a game instead of a question form. The starter has **no game
of its own**: your team's Devin writes a new one from your game stickies, in
two files. Everything that keeps the app working (grading, answers reaching
screen 4, the demo video, the check) is already done in the locked core.

> **Paste into your team's Devin:** Our Practice is a game. Read the game
> stickies on our Practice card and build a new game from them in
> `src/features/game/team/`, following `src/features/game/README.md`.

## 1. Turn game mode on

In `mission.config.ts`:

```ts
practice: { questionTypes: ["multiple_choice"], count: 5, mode: "game" },
```

- Game mode is **multiple choice only**. Any other type shows an error on
  screen 3 and fails `npm run check`.
- Rewrite `fixtures/generate-practice.json` so every question is multiple
  choice (the check validates it against the config).
- `mode: "quiz"` (the default) brings back the form, unchanged.

## 2. Turn every sticky into a rule

Read **every** game sticky first. Then write down five rules — one line each —
before any code. Each sticky feeds one or more of them:

| Rule | Question it answers | Example sticky → rule |
|---|---|---|
| **Answer** | How does the learner pick an answer? | "Shoot the target" → fire a shot; the target it hits is the answer |
| **Move** | What moves, and how is it controlled? | "Targets move left and right" → targets slide back and forth |
| **Right** | What happens on a right answer? | "Opens the next planet" → a path lights up, the rocket flies on |
| **Wrong** | What happens on a wrong answer? | "Sends you back one step" → rocket returns to the last planet |
| **Stakes** | What's at risk? | "A miss costs a life" → `lives: 3`, a wrong try or a miss costs one |

**Invent the game the stickies describe — don't copy an example.** The three
games in `examples/` show how to use the parts; they are not templates to
reskin, and the check fails if your team files import one.

**Fill the gaps.** Stickies rarely say everything (how many lives? can you
retry? what happens if you miss everything?). Add the smallest rule that makes
it playable, and list each one in `addedRules` in `game.config.ts` — the intro
screen shows them under "We added", and you tell the team what you added.

## 3. What makes it a game (not a quiz with pictures)

- **Real-time movement.** Something moves every frame in `update()` — the
  player, the targets, a projectile. Answers are things in the world.
- **Controls you feel.** Use the input helpers: tap, drag/swipe, arrows/WASD,
  mouse aim. Picking an answer should take a skill-free action, not a hard one:
  the learner is practicing the subject, not their reflexes.
- **Feedback in the world.** On every try: `effects` (particles, shake, flash,
  `+points` popup), the target turns green/red (`markRight` / `markWrong`),
  and sound plays. The wrapper also shows the right/wrong message.
- **Lives that mean something.** Each wrong try costs a life (the wrapper does
  it); call `ctx.loseLife()` for in-world failures the stickies describe (a
  missed catch). At zero lives the round ends on the game-over screen and the
  answers already given still count.

## 4. The two files you write

`src/features/game/team/` starts as a template marked `template: true`.
Replace both files and delete those lines.

**`game.config.ts`** — words and numbers from the stickies:
`title`, `howToPlay` (lines shown before the game starts), `rightMessages`,
`wrongMessages`, `gameOverMessage`, `finishedMessage`, `lives`,
`points: { right, comboBonus }`, `difficulty` (`easy` | `normal` | `hard`,
read as `ctx.speed`), `colors` (any CSS colors), `addedRules`.

**`TeamGame.ts`** — one Phaser 3 scene:

```ts
import { createTarget, defineGame, makeEffects } from "../core";

export default defineGame({
  id: "our-game",
  gravity: 0,             // optional Arcade physics gravity
  create(scene, ctx) {   // build the world once
    return {
      showQuestion(q) {},   // place one target per q.choices item
      select(i) {},         // number key i+1: highlight / aim / steer at choice i
      act() {},             // Enter / Space: do your action toward ctx.selected
      update(time, delta) {}, // every frame
    };
  },
});
```

When the learner's action lands on a choice, call
`const r = await ctx.answer(question.id, choice.key)`. `r.correct` says right
or wrong; `r.rightChoice` reveals the right key (the browser never gets answers
before a try). Then react in the world. After a right answer call `ctx.next()`
(or the wrapper moves on after 2.5 s). Retrying after a wrong try is fine:
only the **first try** is graded.

### What `ctx` gives you

| | |
|---|---|
| `ctx.layout` | `width`, `height`, `portrait`, `u` (1% of the short side — size everything with it) |
| `ctx.theme` | `color.*` (Phaser numbers), `css.*` (strings), `font` |
| `ctx.question()`, `ctx.questions` | the current question / all of them (`prompt`, `choices[{ key, label, index }]`) |
| `ctx.answer`, `ctx.next`, `ctx.loseLife`, `ctx.finish` | report a try, move on, cost a life, end early |
| `ctx.state`, `score`, `lives`, `combo`, `selected` | the round, read-only |
| `ctx.learnerName`, `ctx.config`, `ctx.speed`, `ctx.reducedMotion` | |

### Shared parts (`import { ... } from "../core"`)

- **Targets:** `createTarget(scene, ctx, choice, { x, y, width, height, shape })`
  — a labeled answer you place anywhere; labels shrink to fit. `.onTap()`,
  `.highlight()`, `.markRight()`, `.markWrong()`, `.reset()`, `.contains(x, y)`.
  `spread(n, box, "row" | "column" | "grid" | "arc")` gives spots.
- **Effects:** `makeEffects(scene, ctx)` → `burst`, `shake`, `flash`, `popup`,
  `confetti`. `sound.action()` and friends (Web Audio, muted by the mute button).
- **Input:** `onTap`, `onSwipe` (direction + power), `onPointerMove`,
  `aimAngle`, `directionKeys` (arrows + WASD).
- **Movement:** `addBody` / `launch` (Arcade physics), `tweenTo`,
  `followCamera`, `tileGrid`, `NodeMap` (places joined by paths, with `path`
  and `moveAlong`).
- **Gotchas:** to put a physics object back (a ball, a ship), call
  `body.reset(x, y)`; `setPosition` alone gets undone by the physics step.
  Don't let one target sit in front of another on the way to it (check the
  phone layout too, where the screen is narrow and tall).
- Plus all of Phaser 3 (`import Phaser from "phaser"`): particles, tweens,
  cameras, tilemaps. Draw shapes in code; small local images can go in
  `public/game/`. Nothing from the internet.

The wrapper already draws the game bar (question X of Y, score, lives, combo,
mute), the prompt, and the intro, game-over and finished screens — don't
redraw them.

## 5. Rules you can't break

- **Keyboard path (required).** Number keys `1`–`N` call `select(N-1)`;
  Enter/Space calls `act()`. `act()` must lead to `ctx.answer` for the
  selected choice within a few seconds (if it doesn't, the wrapper records the
  selected choice and logs a warning). This is how keyboard-only learners play
  and how `npm run demo:record` plays your game.
- **Locked core.** `src/features/game/core/` is in `core.lock.json`; changing
  it fails the check. Only edit `src/features/game/team/`.
- **Phones and laptops.** The game fills the width: portrait on a phone,
  landscape on a laptop. Place everything from `ctx.layout`, never fixed pixels.
- **Reduced motion.** Effects calm themselves; if your game shakes or spins
  things itself, check `ctx.reducedMotion`.

## 6. Try it

```bash
npm run dev           # screen 3 plays your game; also try a phone-sized window
npm run check         # every line PASS
npm run demo:record   # plays your game with the keyboard and records it
```

To look at a reference game locally: `NEXT_PUBLIC_GAME_EXAMPLE=aim-launch npm run dev`
(`aim-launch`, `move-map`, `catch-falling`). Never ship with it set — the check fails.
