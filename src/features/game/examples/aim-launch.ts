// REFERENCE GAME — off by default, never shipped as a team's game.
// Mechanic: aim a launcher and fire a shot at the right answer.
// Shows: mouse/drag aim, physics launch, targets in an arc, retry until right.
import type Phaser from "phaser";
import { addBody, aimAngle, createTarget, defineGame, defineGameConfig, launch, makeEffects, onPointerMove, spread, type Target } from "../core";

export const config = defineGameConfig({
  title: "Reference: aim & launch",
  howToPlay: ["Drag or move to aim, release or click to fire", "Hit the right answer to score", "A wrong hit costs a life — aim again"],
  rightMessages: ["Direct hit!", "Bullseye!"],
  wrongMessages: ["Wrong target!", "Missed the mark"],
  gameOverMessage: "Out of shots!",
  finishedMessage: "Every target cleared!",
  lives: 3,
  points: { right: 10, comboBonus: 5 },
  difficulty: "normal",
});

export const game = defineGame({
  id: "example-aim-launch",
  create(scene, ctx) {
    const { width: W, height: H, u } = ctx.layout;
    const fx = makeEffects(scene, ctx);
    const base = { x: W / 2, y: H - 8 * u };
    const barrel = scene.add.rectangle(base.x, base.y, 14 * u, 3 * u, ctx.theme.color.primary).setOrigin(0, 0.5);
    scene.add.circle(base.x, base.y, 5 * u, ctx.theme.color.text);
    let targets: Target[] = [];
    let shot: Phaser.GameObjects.Arc | null = null;
    let angle = -Math.PI / 2;
    let busy = false;

    const aim = (a: number) => {
      angle = Math.max(-Math.PI + 0.15, Math.min(-0.15, a));
      barrel.setRotation(angle);
    };
    const fire = () => {
      if (shot || busy || !ctx.question()) return;
      shot = scene.add.circle(base.x, base.y, 2.4 * u, ctx.theme.color.primary);
      addBody(scene, shot, { circle: true });
      launch(shot, angle, 140 * u * ctx.speed);
      fx.burst(base.x, base.y, ctx.theme.color.primary, 8);
    };
    const hit = async (t: Target) => {
      const q = ctx.question();
      shot?.destroy();
      shot = null;
      if (!q) return;
      busy = true;
      const r = await ctx.answer(q.id, t.choice.key);
      if (r.correct) {
        t.markRight();
        fx.burst(t.x, t.y, ctx.theme.color.right);
        fx.popup(t.x, t.y, `+${ctx.config.points.right}`);
        scene.time.delayedCall(900, () => ctx.next());
      } else {
        t.markWrong();
        fx.shake();
        fx.flash(ctx.theme.color.wrong);
        scene.time.delayedCall(700, () => t.reset());
        busy = false;
      }
    };

    onPointerMove(scene, () => aim(aimAngle(scene, base.x, base.y)));
    scene.input.on("pointerup", () => fire());

    return {
      showQuestion(q) {
        targets.forEach((t) => t.destroy());
        busy = false;
        const box = { x: W * 0.08, y: H * 0.08, width: W * 0.84, height: H * 0.5 };
        const pts = spread(q.choices.length, box, "arc");
        targets = q.choices.map((c, i) => createTarget(scene, ctx, c, { ...pts[i], width: ctx.layout.portrait ? 30 * u : 24 * u, height: 13 * u }));
      },
      select(i) {
        targets.forEach((t, j) => t.highlight(i === j));
        const t = targets[i];
        if (t) aim(Math.atan2(t.y - base.y, t.x - base.x));
      },
      act: fire,
      update() {
        if (!shot) return;
        const t = targets.find((x) => x.contains(shot!.x, shot!.y));
        if (t) void hit(t);
        else if (shot.y < -10 || shot.x < -10 || shot.x > W + 10) {
          shot.destroy();
          shot = null;
        }
      },
    };
  },
});
