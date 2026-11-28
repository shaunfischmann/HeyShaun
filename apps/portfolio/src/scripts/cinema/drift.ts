// Drift gallery: three lanes at three depths. Pure: no DOM access.

export interface LaneParallax {
  /** horizontal and vertical scroll parallax factors */
  sx: number;
  sy: number;
}

/** The nearer the lane, the more it moves with scroll. */
export const LANES: { back: LaneParallax; mid: LaneParallax; front: LaneParallax } = {
  back: { sx: 0.05, sy: 0.12 },
  mid: { sx: 0.13, sy: 0.05 },
  front: { sx: 0.28, sy: -0.05 },
};

/** Deal artworks into the front, mid and back lanes in turn. */
export function splitLanes<T>(items: T[]): { front: T[]; mid: T[]; back: T[] } {
  return {
    front: items.filter((_, i) => i % 3 === 0),
    mid: items.filter((_, i) => i % 3 === 1),
    back: items.filter((_, i) => i % 3 === 2),
  };
}

/** Repeat a lane's items (in order) until it holds at least `min`, so one row copy is wider than the lane. */
export function fillLane<T>(items: T[], min: number): T[] {
  if (items.length === 0) return [];
  return Array.from({ length: Math.max(min, items.length) }, (_, i) => items[i % items.length]);
}

/** Lane offset for a gallery whose top sits `top` px from the viewport top; zero when centred. */
export function laneOffset(top: number, height: number, vh: number, lane: LaneParallax): { x: number; y: number } {
  const off = top + height / 2 - vh / 2;
  return { x: off * lane.sx, y: off * lane.sy };
}

/** Card tilt (deg) for a pointer at (u, v) inside the card, both 0..1. */
export const tiltFor = (u: number, v: number): { rx: number; ry: number } => ({
  rx: (0.5 - v) * 12,
  ry: (u - 0.5) * 16,
});
