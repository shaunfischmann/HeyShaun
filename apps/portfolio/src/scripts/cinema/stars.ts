// Starfield data for the ambient background. Pure: no DOM access.

export interface Star {
  x: number;
  y: number;
  /** radius in px */
  r: number;
  /** base alpha */
  a: number;
  /** twinkle speed */
  s: number;
  /** twinkle phase */
  p: number;
  /** vertical scroll parallax factor */
  d: number;
}

/** One star per 4000px²; 8% are big, brighter-moving foreground stars. */
export function makeStars(w: number, h: number, rand: () => number = Math.random): Star[] {
  return Array.from({ length: Math.round((w * h) / 4000) }, () => {
    const big = rand() < 0.08;
    return {
      x: rand() * w,
      y: rand() * h,
      r: big ? 0.9 + rand() * 0.7 : 0.35 + rand() * 0.55,
      a: 0.25 + rand() * 0.6,
      s: 0.3 + rand() * 1.4,
      p: rand() * 6.28,
      d: big ? 0.08 : 0.015 + rand() * 0.03,
    };
  });
}

/** Where a star sits on screen after scrolling, wrapped inside the viewport height. */
export function starScreenY(star: Pick<Star, "y" | "d">, scrollY: number, h: number): number {
  return (((star.y - scrollY * star.d) % h) + h) % h;
}
