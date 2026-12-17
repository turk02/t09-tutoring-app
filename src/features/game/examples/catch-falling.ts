// REFERENCE GAME — off by default, never shipped as a team's game.
// Mechanic: answers fall in lanes; slide the catcher under the right one.
// Shows: continuous real-time motion, drag + arrow steering, lanes, a missed catch costing a life.
import Phaser from "phaser";
import { createTarget, defineGame, defineGameConfig, directionKeys, makeEffects, onPointerMove, type Target } from "../core";

export const config = defineGameConfig({
  title: "Reference: catch it",
  howToPlay: ["Slide the catcher with arrows / A-D or by dragging", "Catch the right answer as it falls", "Catching a wrong one — or letting the right one drop — costs a life"],
  rightMessages: ["Caught it!", "Great catch!"],
  wrongMessages: ["Wrong catch!", "Oops — not that one"],
  gameOverMessage: "Dropped too many!",
  finishedMessage: "Everything caught!",
  lives: 3,
  points: { right: 10, comboBonus: 5 },
  difficulty: "normal",
});

export const game = defineGame({
  id: "example-catch-falling",
  create(scene, ctx) {
    const { width: W, height: H, u } = ctx.layout;
    const fx = makeEffects(scene, ctx);
    const catcherY = H - 6 * u;
    const catcher = scene.add.rectangle(W / 2, catcherY, 22 * u, 4 * u, ctx.theme.color.primary).setDepth(10);
    const keys = directionKeys(scene);
    let items: Target[] = [];
    let lanes = 1;
    let busy = false;
    let rush = 1;
    const laneX = (i: number) => ((i + 0.5) / lanes) * W;

    const drop = (t: Target, i: number) => t.setPosition(laneX(i), -10 * u - Math.random() * H * 0.4);
    const caught = async (t: Target) => {
      const q = ctx.question();
      if (!q || busy) return;
      busy = true;
      const r = await ctx.answer(q.id, t.choice.key);
      fx.burst(t.x, catcherY, r.correct ? ctx.theme.color.right : ctx.theme.color.wrong);
      if (r.correct) {
        t.markRight();
        fx.popup(t.x, catcherY - 8 * u, `+${ctx.config.points.right}`);
        scene.time.delayedCall(700, () => ctx.next());
      } else {
        fx.shake();
        drop(t, t.choice.index);
        busy = false;
      }
    };

    onPointerMove(scene, (x, _y, down) => down && (catcher.x = x));

    return {
      showQuestion(q) {
        items.forEach((t) => t.destroy());
        lanes = q.choices.length;
        busy = false;
        rush = 1;
        items = q.choices.map((c) => createTarget(scene, ctx, c, { x: 0, y: 0, width: Math.min(W / lanes - 2 * u, 30 * u), height: 11 * u, shape: "circle" }));
        items.forEach((t, i) => drop(t, i));
      },
      select(i) {
        if (i < lanes) catcher.x = laneX(i);
        items.forEach((t, j) => t.highlight(i === j));
      },
      act() {
        rush = 4;
      },
      update(_time, delta) {
        if (busy) return;
        catcher.x = Phaser.Math.Clamp(catcher.x + keys.axis.x * 0.08 * u * delta, 0, W);
        for (const t of items) {
          t.y += 0.02 * u * delta * ctx.speed * rush;
          if (t.y >= catcherY - 4 * u && Math.abs(t.x - catcher.x) < 13 * u) return void caught(t);
          if (t.y > H + 8 * u) {
            drop(t, t.choice.index);
            rush = 1;
          }
        }
      },
    };
  },
});
