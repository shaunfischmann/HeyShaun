// Shared numeric helpers for the cinematic layout and motion. Pure: no DOM access.

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/** Hermite smoothstep of v between edges a and b. */
export function smoothstep(a: number, b: number, v: number): number {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Font size that makes text measured `widthAt100px` wide at 100px exactly `target` wide. */
export const fitFontSize = (widthAt100px: number, target: number): number => (100 * target) / widthAt100px;

/** Side gutter: clamp(16px, 4vw, 40px). */
export const gutter = (vw: number): number => Math.max(16, Math.min(40, vw * 0.04));

/** Width both hero name lines are fitted to. */
export const heroNameWidth = (vw: number): number => Math.min(1160, vw - 2 * gutter(vw));
