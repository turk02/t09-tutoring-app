// LOCKED (core). Answer targets: a labeled object per choice, placed wherever
// the game decides. Labels shrink and wrap to fit and keep a dark outline so
// they stay readable on any background.
import Phaser from "phaser";
import type { GameChoice, GameContext } from "./contract";

export type TargetShape = "rect" | "circle" | "none";

export interface TargetOptions {
  x: number;
  y: number;
  width?: number;
  height?: number;
  shape?: TargetShape;
  fill?: number;
  /** Show a "1", "2"... key badge on the corner for the keyboard path. Default true. */
  showKey?: boolean;
}

export class Target extends Phaser.GameObjects.Container {
  readonly choice: GameChoice;
  readonly bg: Phaser.GameObjects.Shape | null;
  readonly label: Phaser.GameObjects.Text;
  readonly w: number;
  readonly h: number;
  private ctx: GameContext;
  private baseFill: number;

  constructor(scene: Phaser.Scene, ctx: GameContext, choice: GameChoice, o: TargetOptions) {
    super(scene, o.x, o.y);
    const u = ctx.layout.u;
    this.ctx = ctx;
    this.choice = choice;
    this.w = o.width ?? 26 * u;
    this.h = o.height ?? 14 * u;
    this.baseFill = o.fill ?? ctx.theme.color.secondary;
    const shape = o.shape ?? "rect";
    this.bg =
      shape === "rect"
        ? scene.add.rectangle(0, 0, this.w, this.h, this.baseFill, 0.9).setStrokeStyle(u * 0.6, 0xffffff, 0.8)
        : shape === "circle"
          ? scene.add.circle(0, 0, Math.min(this.w, this.h) / 2, this.baseFill, 0.9).setStrokeStyle(u * 0.6, 0xffffff, 0.8)
          : null;
    this.label = scene.add
      .text(0, 0, choice.label, { fontFamily: ctx.theme.font, fontStyle: "bold", color: "#ffffff", align: "center", stroke: "#000000", strokeThickness: u * 0.7 })
      .setOrigin(0.5);
    this.fit();
    if (this.bg) this.add(this.bg);
    this.add(this.label);
    if (o.showKey ?? true) {
      const r = Math.max(2.2 * u, Math.min(this.w, this.h) * 0.16);
      const kx = shape === "circle" ? -Math.min(this.w, this.h) * 0.36 : -this.w / 2 + r * 0.6;
      const ky = shape === "circle" ? -Math.min(this.w, this.h) * 0.36 : -this.h / 2 + r * 0.6;
      const badge = scene.add.circle(kx, ky, r, 0x000000, 0.75).setStrokeStyle(u * 0.3, 0xffffff, 0.9);
      const key = scene.add
        .text(kx, ky, String(choice.index + 1), { fontFamily: ctx.theme.font, fontStyle: "bold", fontSize: `${r * 1.2}px`, color: "#ffffff" })
        .setOrigin(0.5);
      this.add([badge, key]);
    }
    this.setSize(this.w, this.h);
    scene.add.existing(this);
  }

  /** Shrink and wrap the label until it fits inside the target. */
  fit() {
    const u = this.ctx.layout.u;
    const maxW = this.w * 0.9;
    const maxH = this.h * 0.85;
    let size = 6 * u;
    this.label.setWordWrapWidth(maxW, true);
    do {
      this.label.setFontSize(size);
      size -= u * 0.4;
    } while ((this.label.width > maxW || this.label.height > maxH) && size > 2.6 * u);
  }

  /** Make the whole target clickable / tappable. */
  onTap(cb: (t: Target) => void) {
    this.setInteractive({ useHandCursor: true }).on("pointerdown", () => cb(this));
    return this;
  }

  highlight(on = true) {
    this.bg?.setStrokeStyle(this.ctx.layout.u * (on ? 1.2 : 0.6), on ? this.ctx.theme.color.primary : 0xffffff, on ? 1 : 0.8);
    this.setScale(on ? 1.08 : 1);
    return this;
  }
  markRight() {
    this.bg?.setFillStyle(this.ctx.theme.color.right, 0.95);
    return this;
  }
  markWrong() {
    this.bg?.setFillStyle(this.ctx.theme.color.wrong, 0.95);
    return this;
  }
  reset() {
    this.bg?.setFillStyle(this.baseFill, 0.9);
    return this.highlight(false);
  }
  /** Distance from a point to this target's center. */
  distanceTo(x: number, y: number) {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y);
  }
  /** Is (x, y) inside this target's box? */
  contains(x: number, y: number) {
    return Math.abs(x - this.x) <= (this.w * this.scaleX) / 2 && Math.abs(y - this.y) <= (this.h * this.scaleY) / 2;
  }
}

export function createTarget(scene: Phaser.Scene, ctx: GameContext, choice: GameChoice, options: TargetOptions) {
  return new Target(scene, ctx, choice, options);
}

/** Evenly spaced points for n things in a box: a row, a column, a grid, or an arc. The game picks. */
export function spread(n: number, box: { x: number; y: number; width: number; height: number }, arrangement: "row" | "column" | "grid" | "arc" = "row") {
  const pts: { x: number; y: number }[] = [];
  const cols = arrangement === "grid" ? Math.ceil(Math.sqrt(n)) : arrangement === "column" ? 1 : n;
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    if (arrangement === "arc") {
      const a = Math.PI * (1 - (i + 0.5) / n);
      pts.push({ x: box.x + box.width / 2 + (Math.cos(a) * box.width) / 2, y: box.y + box.height - Math.sin(a) * box.height });
    } else {
      const c = i % cols, r = Math.floor(i / cols);
      pts.push({ x: box.x + ((c + 0.5) / cols) * box.width, y: box.y + ((r + 0.5) / rows) * box.height });
    }
  }
  return pts;
}
