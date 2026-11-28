// Opening titles layout: where the fitted name lines, portrait, halo and flare sit in the pinned frame.
// Pure: no DOM access. All values are px in frame coordinates.
import { heroNameWidth } from "./math.ts";

export interface HeroLayoutInput {
  /** frame width / height */
  fw: number;
  fh: number;
  /** rendered heights of the fitted SHAUN and FISCHMANN lines */
  h1: number;
  h2: number;
  /** billing block height and letterbox bar height */
  billingH: number;
  lbH: number;
  /** width the name was fitted to; defaults to the full heroNameWidth(fw) */
  nameWidth?: number;
}

// The portrait and the name share the space between the nav (top) and the billing block (bottom).
const NAV_CLEARANCE = 78;
const billingTop = (fh: number, billingH: number, lbH: number) => fh - lbH - 26 - billingH;

/**
 * Tallest the two name lines may be (gap included) so the portrait's head still fits above them and
 * the billing block below: 60% of the space between the nav and the billing block. On short laptop
 * windows the full-width name is taller than this, so it is fitted to a narrower width instead.
 */
export const maxNameHeight = (fh: number, billingH: number, lbH: number): number =>
  Math.max(0, (billingTop(fh, billingH, lbH) - 18 - NAV_CLEARANCE) * 0.6);

export interface HeroLayout {
  W: number;
  x0: number;
  Y0: number;
  line2Top: number;
  PH: number;
  portLeft: number;
  portTop: number;
  haloSize: number;
  haloLeft: number;
  haloTop: number;
  flareTop: number;
}

export function heroLayout({ fw, fh, h1, h2, billingH, lbH, nameWidth }: HeroLayoutInput): HeroLayout {
  const W = nameWidth ?? heroNameWidth(fw);
  const x0 = (fw - W) / 2;
  const gap = h2 * 0.06;
  const nameH = h1 + gap + h2;

  // Space the portrait may use: below the nav, above the billing block.
  const billTop = billingTop(fh, billingH, lbH);
  const top = NAV_CLEARANCE;
  const bot = billTop - 18;

  const PHmax = Math.max(nameH * 2.1, Math.min(fw * 0.95, 520));
  const PH = Math.max(nameH * 1.5, Math.min((bot - top) * 0.98, PHmax));

  // Head top and portrait bottom, relative to the name's top (portrait bottom fades under FISCHMANN).
  const a = nameH - 0.84 * PH;
  const b = nameH + 0.08 * PH;
  const Y0 = Math.max(top - a, (top + bot) / 2 - (a + b) / 2);

  const haloSize = PH * 1.35;
  return {
    W,
    x0,
    Y0,
    line2Top: Y0 + h1 + gap,
    PH,
    portLeft: fw / 2 - PH * 0.505,
    portTop: Y0 + b - PH,
    haloSize,
    haloLeft: fw / 2 - haloSize / 2,
    haloTop: Y0 + a + PH * 0.32 - haloSize / 2,
    flareTop: Y0 + a + PH * 0.2,
  };
}
