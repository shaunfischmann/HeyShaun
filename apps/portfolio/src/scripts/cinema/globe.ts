// Skill globe: nodes on a Fibonacci sphere, projected with perspective and depth of field.
// Pure: no DOM access.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface NodeProjection {
  /** px from the globe centre */
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** px */
  blur: number;
  /** 0 = far side, 1 = nearest */
  depth: number;
}

/** n evenly spread points on the unit sphere, first one near the top. */
export function fibonacciSphere(n: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const theta = i * 2.39996;
    return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
  });
}

/**
 * On-screen scale of a skill button of `size` px: its depth scale, shrunk with small globes
 * (sizeFactor), but never below a 24px touch target.
 */
export const screenScale = (projected: number, sizeFactor: number, size: number): number =>
  Math.max(projected * sizeFactor, 24 / size);

/** Rotate p around Y by ay, then around X by ax, and project it onto a globe of radius R. */
export function projectNode(p: Vec3, ay: number, ax: number, R: number): NodeProjection {
  const x1 = p.x * Math.cos(ay) + p.z * Math.sin(ay);
  const z1 = -p.x * Math.sin(ay) + p.z * Math.cos(ay);
  const y2 = p.y * Math.cos(ax) - z1 * Math.sin(ax);
  const z2 = p.y * Math.sin(ax) + z1 * Math.cos(ax);

  const P = R * 4.2;
  const s = P / (P - z2 * R);
  const t = (z2 + 1) / 2;
  return {
    x: x1 * R * s,
    y: y2 * R * s,
    scale: s * (0.72 + 0.34 * t),
    opacity: 0.42 + 0.58 * t,
    blur: t < 0.32 ? (0.32 - t) * 6 : 0,
    depth: t,
  };
}
