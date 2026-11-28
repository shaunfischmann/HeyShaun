// Scroll-driven poses: where an element should be, given where its top sits in the viewport.
// Pure: no DOM access. `top` is the element's top relative to the viewport, `vh` the viewport height.
import { clamp01, easeOutCubic } from "./math.ts";

export interface ChapterPose {
  z: number;
  rotX: number;
  blur: number;
  opacity: number;
  /** em */
  letterSpacing: number;
}

/** Chapter titles fly in from depth, then keep coming toward the camera as they leave. */
export function chapterPose(top: number, vh: number): ChapterPose {
  const t = easeOutCubic(clamp01((vh - top) / (vh * 0.62)));
  const out = clamp01((vh * 0.1 - top) / (vh * 0.55));
  return {
    z: -(1 - t) * 340 + out * 160,
    rotX: (1 - t) * 30 - out * 8,
    blur: (1 - t) * 10 + out * 4,
    opacity: Math.min(1, 0.08 + t) * (1 - out * 0.85),
    letterSpacing: (1 - t) * 0.22,
  };
}

export interface RisePose {
  y: number;
  z: number;
  rotX: number;
  opacity: number;
  atRest: boolean;
}

/** Content blocks lift into place and are fully at rest once their top reaches 55% of the viewport. */
export function risePose(top: number, vh: number): RisePose {
  const t = easeOutCubic(clamp01((vh - top) / (vh * 0.45)));
  if (t >= 0.999) return { y: 0, z: 0, rotX: 0, opacity: 1, atRest: true };
  return { y: (1 - t) * 70, z: -(1 - t) * 160, rotX: (1 - t) * 12, opacity: 0.12 + 0.88 * t, atRest: false };
}

/** Vertical parallax: zero when the element is centred in the viewport. */
export const parallaxY = (top: number, height: number, vh: number, speed: number): number =>
  -(top + height / 2 - vh / 2) * speed;

/** How far (px) the finale planet still sits below its resting place. */
export const planetRise = (top: number, vh: number): number =>
  (1 - easeOutCubic(clamp01((vh - top) / (vh * 0.85)))) * 180;
