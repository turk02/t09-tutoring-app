// LOCKED (core). Feedback effects for any game: particles, shake, flash,
// "+points" popups. They tone themselves down under prefers-reduced-motion.
import type Phaser from "phaser";
import type { GameContext } from "./contract";

const DOT = "game-dot";

function dotTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(DOT)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
  g.generateTexture(DOT, 16, 16);
  g.destroy();
}

export function makeEffects(scene: Phaser.Scene, ctx: GameContext) {
  dotTexture(scene);
  const u = ctx.layout.u;
  const calm = ctx.reducedMotion;

  return {
    /** A burst of particles at (x, y). */
    burst(x: number, y: number, color: number = ctx.theme.color.primary, count = 24) {
      const n = calm ? Math.ceil(count / 4) : count;
      const em = scene.add.particles(x, y, DOT, {
        speed: { min: 8 * u, max: 30 * u },
        scale: { start: u / 10, end: 0 },
        lifespan: calm ? 300 : 650,
        tint: color,
        emitting: false,
      });
      em.setDepth(1000);
      em.explode(n);
      scene.time.delayedCall(800, () => em.destroy());
    },
    /** Shake the camera. Off under reduced motion. */
    shake(ms = 220, intensity = 0.012) {
      if (!calm) scene.cameras.main.shake(ms, intensity);
    },
    /** Flash the screen a color. */
    flash(color: number = ctx.theme.color.right, ms = 180) {
      const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
      scene.cameras.main.flash(ms, r, g, b, true);
      if (calm) scene.cameras.main.resetFX();
    },
    /** Floating text that rises and fades, e.g. popup(x, y, "+10"). */
    popup(x: number, y: number, text: string, color: string = ctx.theme.css.right) {
      const t = scene.add
        .text(x, y, text, { fontFamily: ctx.theme.font, fontSize: `${7 * u}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: u * 0.8 })
        .setOrigin(0.5)
        .setDepth(1001);
      scene.tweens.add({ targets: t, y: y - 12 * u, alpha: 0, duration: calm ? 500 : 900, ease: "Cubic.easeOut", onComplete: () => t.destroy() });
    },
    /** Confetti across the top of the screen. */
    confetti() {
      const colors = [ctx.theme.color.primary, ctx.theme.color.secondary, ctx.theme.color.right];
      for (let i = 0; i < (calm ? 2 : 6); i++) {
        this.burst(((i + 0.5) / 6) * ctx.layout.width, ctx.layout.height * 0.2, colors[i % 3], 18);
      }
    },
  };
}

export type Effects = ReturnType<typeof makeEffects>;
