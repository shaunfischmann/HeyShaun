// Opening titles camera: pointer turns the rig, scrolling the pinned frame pushes the camera in.
// Pure: no DOM access.
import { clamp01, easeOutCubic, smoothstep } from "./math.ts";

export interface HeroCamera {
  /** px toward the viewer */
  rigZ: number;
  /** deg */
  rotX: number;
  rotY: number;
  frontOpacity: number;
  backOpacity: number;
  dustOpacity: number;
  billingOpacity: number;
  /** px */
  billingY: number;
  /** letterbox bar height, px */
  letterbox: number;
  /** opacity of the fade-to-background overlay */
  fade: number;
}

/**
 * @param p  pinned-scroll progress 0..1
 * @param mx pointer x, -1..1
 * @param my pointer y, -1..1
 * @param lbMax letterbox height at rest (0 in light theme or reduced motion)
 */
export function heroCamera(p: number, mx: number, my: number, lbMax: number): HeroCamera {
  const e = easeOutCubic(p);
  return {
    rigZ: e * 270,
    rotX: -my * 3.2 + e * 5,
    rotY: mx * 5.5,
    frontOpacity: 1 - smoothstep(0.25, 0.75, p),
    backOpacity: 1 - smoothstep(0.45, 1, p) * 0.8,
    dustOpacity: 1 - smoothstep(0.5, 1, p),
    billingOpacity: 1 - clamp01(p * 2.4),
    billingY: 0 - p * 90, // written as a subtraction so p = 0 gives 0, not -0
    letterbox: lbMax * (1 - clamp01(p * 2.2)),
    fade: smoothstep(0.62, 1, p) * 0.92,
  };
}

/** Progress through the pinned part of the hero (its height minus one viewport). */
export const heroProgress = (scrollY: number, heroTop: number, heroH: number, vh: number): number =>
  clamp01((scrollY - heroTop) / Math.max(1, heroH - vh));
