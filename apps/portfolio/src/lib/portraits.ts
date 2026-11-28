// The two opening-title portraits (light and dark theme), built once and shared by the hero markup
// and the <head> preload.
import { getImage } from "astro:assets";
import darkShaun from "../assets/avatar/dark-shaun-transparent.webp";
import lightShaun from "../assets/avatar/light-shaun-transparent.webp";

// The portrait is at most ~630px tall in the opening titles
export const PORTRAIT_SIZES = "(max-width: 48em) 95vw, 640px";
const widths = [400, 800, 1600];

export async function getPortraits() {
  const [light, dark] = await Promise.all([
    getImage({ src: lightShaun, widths, format: "webp" }),
    getImage({ src: darkShaun, widths, format: "webp" }),
  ]);
  return {
    light: { image: light, width: lightShaun.width, height: lightShaun.height },
    dark: { image: dark, width: darkShaun.width, height: darkShaun.height },
  };
}
