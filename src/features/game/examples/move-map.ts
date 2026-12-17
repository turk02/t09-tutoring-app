// REFERENCE GAME — off by default, never shipped as a team's game.
// Mechanic: drive a vehicle around a map and park on the right answer.
// Shows: arrow/WASD driving, tap-to-drive, tile grid, auto-drive on the keyboard path.
import Phaser from "phaser";
import { createTarget, defineGame, defineGameConfig, directionKeys, makeEffects, onTap, spread, tileGrid, tweenTo, type Target } from "../core";

export const config = defineGameConfig({
  title: "Reference: drive the map",
  howToPlay: ["Drive with the arrow keys / WASD, or tap where to go", "Park on the right answer", "A wrong stop costs a life and sends you home"],
  rightMessages: ["Arrived!", "Right spot!"],
  wrongMessages: ["Wrong stop!", "Not this one"],
  gameOverMessage: "Out of fuel!",
  finishedMessage: "Trip complete!",
  lives: 3,
  points: { right: 10, comboBonus: 5 },
  difficulty: "normal",
});

export const game = defineGame({
  id: "example-move-map",
  create(scene, ctx) {
    const { width: W, height: H, u } = ctx.layout;
    const fx = makeEffects(scene, ctx);
    const grid = tileGrid(8, 8, { x: 0, y: 0, width: W, height: H });
    const g = scene.add.graphics().lineStyle(1, ctx.theme.color.secondary, 0.4);
    for (let c = 0; c <= grid.cols; c++) g.lineBetween(c * grid.cellWidth, 0, c * grid.cellWidth, H);
    for (let r = 0; r <= grid.rows; r++) g.lineBetween(0, r * grid.cellHeight, W, r * grid.cellHeight);
    const home = { x: W / 2, y: H / 2 };
    const car = scene.add.triangle(home.x, home.y, 0, 5 * u, 2.5 * u, -5 * u, 5 * u, 5 * u, ctx.theme.color.primary).setDepth(10);
    const keys = directionKeys(scene);
    let targets: Target[] = [];
    let busy = false;
    let goal: { x: number; y: number } | null = null;

    const arrive = async (t: Target) => {
      const q = ctx.question();
      if (!q || busy) return;
      busy = true;
      goal = null;
      const r = await ctx.answer(q.id, t.choice.key);
      if (r.correct) {
        t.markRight();
        fx.burst(t.x, t.y, ctx.theme.color.right);
        fx.popup(t.x, t.y, `+${ctx.config.points.right}`);
        scene.time.delayedCall(900, () => ctx.next());
      } else {
        t.markWrong();
        fx.shake();
        await tweenTo(scene, car, home, 500);
        t.reset();
        busy = false;
      }
    };

    onTap(scene, (x, y) => !busy && (goal = { x, y }));

    return {
      showQuestion(q) {
        targets.forEach((t) => t.destroy());
        car.setPosition(home.x, home.y);
        busy = false;
        goal = null;
        const pad = 14 * u;
        const corners = spread(4, { x: pad, y: pad, width: W - 2 * pad, height: H - 2 * pad }, "grid");
        const pts = q.choices.length <= 4 ? corners.map((p) => ({ x: p.x < home.x ? pad : W - pad, y: p.y < home.y ? pad : H - pad })) : spread(q.choices.length, { x: 0, y: 0, width: W, height: H * 0.3 }, "row");
        targets = q.choices.map((c, i) => createTarget(scene, ctx, c, { ...pts[i], width: 24 * u, height: 14 * u }));
      },
      select(i) {
        targets.forEach((t, j) => t.highlight(i === j));
      },
      act() {
        const t = targets[ctx.selected];
        if (t && !busy) goal = { x: t.x, y: t.y };
      },
      update(_time, delta) {
        if (busy) return;
        const speed = 0.06 * u * ctx.speed * delta;
        let { x: dx, y: dy } = keys.axis;
        if (dx || dy) goal = null;
        else if (goal) {
          const d = Phaser.Math.Distance.Between(car.x, car.y, goal.x, goal.y);
          if (d < speed) goal = null;
          else {
            dx = (goal.x - car.x) / d;
            dy = (goal.y - car.y) / d;
          }
        }
        if (!dx && !dy) return;
        const len = Math.hypot(dx, dy);
        car.x = Phaser.Math.Clamp(car.x + (dx / len) * speed, 0, W);
        car.y = Phaser.Math.Clamp(car.y + (dy / len) * speed, 0, H);
        car.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
        const t = targets.find((x) => x.contains(car.x, car.y));
        if (t) void arrive(t);
      },
    };
  },
});
