// Journey dolly: the pinned sideways camera move through the timeline cards. Pure: no DOM access.
import { clamp01 } from "./math.ts";

export interface CardPose {
  /** px */
  y: number;
  z: number;
  /** deg */
  rotY: number;
  opacity: number;
  /** px */
  blur: number;
  brightness: number;
  hidden: boolean;
}

/** Progress along the horizontal travel, given the pinned section's top relative to the viewport. */
export const hzProgress = (top: number, travel: number): number => (travel > 0 ? clamp01(-top / travel) : 0);

/**
 * Pose of a card `d` half-viewports away from the screen centre (negative = left).
 * Cards turn toward the centre, recede, and soften once they leave the middle of the frame.
 */
export function cardPose(d: number, yOffset: number): CardPose {
  const ad = Math.abs(d);
  const dc = Math.max(-1.5, Math.min(1.5, d));
  const soft = ad > 0.6;
  return {
    y: yOffset * (1 - Math.min(ad, 1) * 0.4),
    z: 0 - Math.min(ad, 1.6) * 280, // subtraction so a centred card gets 0, not -0
    rotY: dc * 24,
    opacity: 1 - clamp01((ad - 0.55) * 0.85),
    blur: soft ? Math.min(5, (ad - 0.6) * 4.5) : 0,
    brightness: soft ? 1 - clamp01((ad - 0.6) * 0.5) : 1,
    hidden: ad > 2.6,
  };
}

/** Title cards sit on the rail; event cards alternate above and below it. */
export const cardYOffset = (index: number, isTitleCard: boolean): number =>
  isTitleCard ? 0 : index % 2 === 1 ? -30 : 30;

/** Index of the card whose centre is closest to the screen centre, for a track translated by x. */
export function nearestCardIndex(centers: number[], x: number, vw: number): number {
  let best = 0;
  let bestDist = Infinity;
  centers.forEach((c, i) => {
    const dist = Math.abs(c + x - vw / 2);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  return best;
}

/** A card's label, or the previous label when the card has none (e.g. "Early life"). */
export const labelAt = (labels: (string | null)[], index: number, previous: string): string =>
  labels[index] ?? previous;

/** "2013-10" → "October 2013" / "octobre 2013"; anything that is not YYYY-MM → "· · ·". */
export function dateLabel(date: string, lang: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(date);
  if (!m) return "· · ·";
  return new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1)),
  );
}
