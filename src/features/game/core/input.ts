// LOCKED (core). Input helpers for any control style. The keyboard answer path
// (1..N + Enter/Space) is handled by the wrapper and calls your select()/act().
import Phaser from "phaser";

export interface Swipe {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  dx: number;
  dy: number;
  /** Radians, Phaser convention (0 = right, -PI/2 = up). */
  angle: number;
  distance: number;
  /** 0..1, how far relative to the screen's short side. */
  power: number;
  ms: number;
}

/** Tap / click anywhere. */
export function onTap(scene: Phaser.Scene, cb: (x: number, y: number) => void) {
  scene.input.on("pointerup", (p: Phaser.Input.Pointer) => {
    if (p.getDistance() < 12) cb(p.x, p.y);
  });
}

/** Drag or swipe / flick: called on release with direction and power. onMove gets the live drag. */
export function onSwipe(scene: Phaser.Scene, cb: (s: Swipe) => void, onMove?: (s: Swipe) => void, minDistance = 20) {
  const short = () => Math.min(scene.scale.width, scene.scale.height);
  const make = (p: Phaser.Input.Pointer): Swipe => {
    const dx = p.x - p.downX, dy = p.y - p.downY;
    const distance = Math.hypot(dx, dy);
    return { startX: p.downX, startY: p.downY, endX: p.x, endY: p.y, dx, dy, angle: Math.atan2(dy, dx), distance, power: Math.min(1, distance / (short() * 0.5)), ms: p.upTime - p.downTime };
  };
  scene.input.on("pointermove", (p: Phaser.Input.Pointer) => p.isDown && onMove?.(make(p)));
  scene.input.on("pointerup", (p: Phaser.Input.Pointer) => {
    const s = make(p);
    if (s.distance >= minDistance) cb(s);
  });
}

/** Arrow keys + WASD as one set. Read .left/.right/.up/.down each frame (true while held). */
export function directionKeys(scene: Phaser.Scene) {
  const kb = scene.input.keyboard;
  const k = kb?.addKeys("LEFT,RIGHT,UP,DOWN,A,D,W,S", false) as Record<string, Phaser.Input.Keyboard.Key> | undefined;
  const down = (...names: string[]) => !!k && names.some((n) => k[n].isDown);
  return {
    get left() { return down("LEFT", "A"); },
    get right() { return down("RIGHT", "D"); },
    get up() { return down("UP", "W"); },
    get down() { return down("DOWN", "S"); },
    /** -1..1 on each axis. */
    get axis() { return { x: (this.right ? 1 : 0) - (this.left ? 1 : 0), y: (this.down ? 1 : 0) - (this.up ? 1 : 0) }; },
  };
}

/** Angle (radians) from a point to the mouse / finger, for aiming. */
export function aimAngle(scene: Phaser.Scene, fromX: number, fromY: number) {
  const p = scene.input.activePointer;
  return Phaser.Math.Angle.Between(fromX, fromY, p.x, p.y);
}

/** Pointer position each move (mouse aim, drag-to-steer). */
export function onPointerMove(scene: Phaser.Scene, cb: (x: number, y: number, isDown: boolean) => void) {
  scene.input.on("pointermove", (p: Phaser.Input.Pointer) => cb(p.x, p.y, p.isDown));
}
