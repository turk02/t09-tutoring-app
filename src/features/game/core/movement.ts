// LOCKED (core). Movement helpers for any game: physics bodies, tweens, a
// follow camera, and a node map for "move along a map" games.
import Phaser from "phaser";

type Movable = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

/** Give an object an Arcade physics body. Returns the body. */
export function addBody(
  scene: Phaser.Scene,
  obj: Movable,
  o: { gravity?: boolean; bounce?: number; velocityX?: number; velocityY?: number; immovable?: boolean; circle?: boolean; collideWorld?: boolean } = {},
) {
  scene.physics.add.existing(obj, !!o.immovable && o.velocityX === undefined && o.velocityY === undefined);
  const body = obj.body as Phaser.Physics.Arcade.Body;
  if (body.setAllowGravity) body.setAllowGravity(o.gravity ?? false);
  if (o.bounce !== undefined && body.setBounce) body.setBounce(o.bounce);
  if (o.velocityX !== undefined || o.velocityY !== undefined) body.setVelocity(o.velocityX ?? 0, o.velocityY ?? 0);
  if (o.immovable && body.setImmovable) body.setImmovable(true);
  if (o.collideWorld && body.setCollideWorldBounds) body.setCollideWorldBounds(true);
  if (o.circle && "width" in obj) body.setCircle((obj as unknown as { width: number }).width / 2);
  return body;
}

/** Launch a physics object at an angle (radians) and speed (px/s). */
export function launch(obj: Movable, angle: number, speed: number) {
  (obj.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
}

/** Tween to a spot; resolves when it arrives. */
export function tweenTo(scene: Phaser.Scene, obj: Movable, to: { x?: number; y?: number; angle?: number; scale?: number }, ms = 400, ease = "Sine.easeInOut") {
  return new Promise<void>((resolve) => scene.tweens.add({ targets: obj, ...to, duration: ms, ease, onComplete: () => resolve() }));
}

/** Camera follows an object, kept inside the world bounds. */
export function followCamera(scene: Phaser.Scene, obj: Movable, world?: { width: number; height: number }, lerp = 0.1) {
  const cam = scene.cameras.main;
  if (world) cam.setBounds(0, 0, world.width, world.height);
  cam.startFollow(obj, true, lerp, lerp);
  return cam;
}

/** Cells of a tile grid inside a box: center points and a lookup. */
export function tileGrid(cols: number, rows: number, box: { x: number; y: number; width: number; height: number }) {
  const cw = box.width / cols, ch = box.height / rows;
  return {
    cols, rows, cellWidth: cw, cellHeight: ch,
    center: (c: number, r: number) => ({ x: box.x + (c + 0.5) * cw, y: box.y + (r + 0.5) * ch }),
    cellAt: (x: number, y: number) => ({ c: Math.floor((x - box.x) / cw), r: Math.floor((y - box.y) / ch) }),
  };
}

export interface MapNode {
  id: string;
  x: number;
  y: number;
  label?: string;
}

/** A simple node map: places joined by paths. Walk it with moveAlong. */
export class NodeMap {
  readonly nodes = new Map<string, MapNode>();
  private edges = new Map<string, Set<string>>();

  constructor(nodes: MapNode[] = [], links: [string, string][] = []) {
    nodes.forEach((n) => this.addNode(n));
    links.forEach(([a, b]) => this.link(a, b));
  }
  addNode(n: MapNode) {
    this.nodes.set(n.id, n);
    if (!this.edges.has(n.id)) this.edges.set(n.id, new Set());
    return this;
  }
  link(a: string, b: string) {
    this.edges.get(a)?.add(b);
    this.edges.get(b)?.add(a);
    return this;
  }
  neighbors(id: string) {
    return [...(this.edges.get(id) ?? [])].map((n) => this.nodes.get(n)!);
  }
  /** Shortest path of node ids from a to b (including both), or []. */
  path(a: string, b: string): string[] {
    const prev = new Map<string, string | null>([[a, null]]);
    const queue = [a];
    while (queue.length) {
      const cur = queue.shift()!;
      if (cur === b) break;
      for (const n of this.edges.get(cur) ?? []) {
        if (prev.has(n)) continue;
        prev.set(n, cur);
        queue.push(n);
      }
    }
    if (!prev.has(b)) return [];
    const out: string[] = [];
    for (let c: string | null = b; c; c = prev.get(c) ?? null) out.unshift(c);
    return out;
  }
  /** Draw the paths and places. */
  draw(scene: Phaser.Scene, o: { line: number; node: number; radius: number; width: number }) {
    const g = scene.add.graphics();
    g.lineStyle(o.width, o.line, 0.7);
    const seen = new Set<string>();
    for (const [a, set] of this.edges) for (const b of set) {
      const key = [a, b].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const na = this.nodes.get(a)!, nb = this.nodes.get(b)!;
      g.lineBetween(na.x, na.y, nb.x, nb.y);
    }
    g.fillStyle(o.node, 1);
    for (const n of this.nodes.values()) g.fillCircle(n.x, n.y, o.radius);
    return g;
  }
  /** Move an object node by node along a path of ids. */
  async moveAlong(scene: Phaser.Scene, obj: Movable, ids: string[], msPerStep = 350) {
    for (const id of ids) {
      const n = this.nodes.get(id);
      if (n) await tweenTo(scene, obj, { x: n.x, y: n.y }, msPerStep);
    }
  }
}
