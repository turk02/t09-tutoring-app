// LOCKED (core). Picks the game size for the space it has: full width, portrait
// on a phone held upright, landscape on a laptop. Rendered at device pixel
// ratio (capped at 2) so text stays sharp.
import type { Layout } from "./contract";

export interface StageSize extends Layout {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
}

export function stageSize(containerWidth: number, viewportHeight: number, devicePixelRatio: number): StageSize {
  const cssWidth = Math.max(280, Math.floor(containerWidth));
  const portrait = cssWidth < 640;
  const maxH = Math.max(320, viewportHeight - (portrait ? 170 : 150));
  const cssHeight = Math.floor(Math.min(portrait ? cssWidth * 1.4 : cssWidth * 0.6, maxH));
  const dpr = Math.min(2, Math.max(1, devicePixelRatio || 1));
  const width = Math.round(cssWidth * dpr);
  const height = Math.round(cssHeight * dpr);
  return { width, height, portrait: height > width, u: Math.min(width, height) / 100, cssWidth, cssHeight, dpr };
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
