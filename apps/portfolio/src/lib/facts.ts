// Figures shown in several places (stats, skills, meta descriptions, structured data, llms.txt).
// The years one is computed when pages are built, from Shaun's start at Apimo, so it moves on its own
// each October with the next deploy. Call it while rendering, never at module load: the build prerenders
// in Cloudflare's runtime, whose clock reads 1970 until a request is being handled.
export const APIMO_START = new Date(Date.UTC(2013, 9, 1)); // October 2013

/** Full years from `start` to `now`, counting a year once its anniversary has passed. */
export function yearsSince(start: Date, now: Date = new Date()): number {
  const years = now.getUTCFullYear() - start.getUTCFullYear();
  const beforeAnniversary =
    now.getUTCMonth() < start.getUTCMonth() ||
    (now.getUTCMonth() === start.getUTCMonth() && now.getUTCDate() < start.getUTCDate());
  return years - (beforeAnniversary ? 1 : 0);
}

export const yearsAtApimo = (): number => yearsSince(APIMO_START);
export const API_INTEGRATIONS = "80+";
/** apimo-partners lists 625 partners (Nov 2026 export) */
export const PARTNERS = "600+";
/** Countries those partners are in (same export) */
export const PARTNER_COUNTRIES = 36;

/** Fills the {years} placeholder used in the translations. */
export const withYears = (text: string): string => text.replaceAll("{years}", String(yearsAtApimo()));
