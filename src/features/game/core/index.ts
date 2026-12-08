// LOCKED (core). Everything a team's game imports: `import { ... } from "../core";`
export * from "./contract";
export { makeEffects, type Effects } from "./effects";
export { sound } from "./sound";
export { createTarget, spread, Target, type TargetOptions, type TargetShape } from "./targets";
export { onTap, onSwipe, onPointerMove, directionKeys, aimAngle, type Swipe } from "./input";
export { addBody, launch, tweenTo, followCamera, tileGrid, NodeMap, type MapNode } from "./movement";
