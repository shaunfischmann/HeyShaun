// The one scroll loop for the whole page.
// - Elements marked [data-chapter], [data-rise] or [data-par="<speed>"] are posed from cached measurements.
// - Sections register onMeasure (layout pass: set heights, cache their own positions) and onFrame
//   (per-frame work) instead of listening to scroll themselves.
import { chapterPose, risePose, parallaxY } from "./poses.ts";

export type FrameFn = (scrollY: number, vh: number) => void;

export const reducedMotion: boolean =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const frameFns: FrameFn[] = [];
const measureFns: Array<() => void> = [];

interface Tracked {
  el: HTMLElement;
  top: number;
  h: number;
  speed: number;
}

let chapters: Tracked[] = [];
let rises: Tracked[] = [];
let pars: Tracked[] = [];
let started = false;
let ticking = false;

export function onFrame(fn: FrameFn): void {
  frameFns.push(fn);
}

export function onMeasure(fn: () => void): void {
  measureFns.push(fn);
}

/** Top of an element in document coordinates. */
export function docTop(el: Element): number {
  return el.getBoundingClientRect().top + window.scrollY;
}

function track(selector: string): Tracked[] {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).map((el) => {
    el.style.transform = "";
    return { el, top: docTop(el), h: el.offsetHeight, speed: parseFloat(el.dataset.par || "0") };
  });
}

function measure(): void {
  for (const fn of measureFns) fn();
  chapters = track("[data-chapter]");
  rises = track("[data-rise]");
  pars = track("[data-par]");
  frame();
}

function frame(): void {
  ticking = false;
  const sy = window.scrollY;
  const vh = window.innerHeight;

  if (!reducedMotion) {
    for (const c of chapters) {
      const p = chapterPose(c.top - sy, vh);
      const s = c.el.style;
      s.transform = `perspective(900px) translateZ(${p.z.toFixed(1)}px) rotateX(${p.rotX.toFixed(2)}deg)`;
      s.filter = p.blur > 0.01 ? `blur(${p.blur.toFixed(2)}px)` : "none";
      s.opacity = p.opacity.toFixed(3);
      s.setProperty("--ls", `${p.letterSpacing.toFixed(3)}em`);
    }
    for (const r of rises) {
      const p = risePose(r.top - sy, vh);
      const s = r.el.style;
      s.transform = p.atRest
        ? "none"
        : `perspective(1200px) translate3d(0, ${p.y.toFixed(1)}px, ${p.z.toFixed(1)}px) rotateX(${p.rotX.toFixed(2)}deg)`;
      s.opacity = p.opacity.toFixed(3);
    }
    for (const q of pars) {
      q.el.style.transform = `translate3d(0, ${parallaxY(q.top - sy, q.h, vh, q.speed).toFixed(1)}px, 0)`;
    }
  }

  for (const fn of frameFns) fn(sy, vh);
}

/** Start the engine once per page. The first measure waits a frame so section scripts can register. */
export function initCinema(): void {
  if (started) return;
  started = true;

  // A deep link (/en/#art from another page, the language switcher) is resolved by the browser before
  // the pinned sections get their real heights, so it lands mid-timeline. Re-apply the hash after the
  // initial measures, unless the visitor has already started scrolling or this is a reload/back.
  let visitorMoved = false;
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    window.addEventListener(type, () => (visitorMoved = true), { once: true, passive: true });
  }
  const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  const freshNavigation = !nav || nav.type === "navigate";
  const measureAndRestoreHash = () => {
    measure();
    if (visitorMoved || !freshNavigation || location.hash.length < 2) return;
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
  };

  requestAnimationFrame(measureAndRestoreHash);
  document.fonts?.ready.then(() => requestAnimationFrame(measureAndRestoreHash));

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    },
    { passive: true },
  );

  let resizeTimer: number | undefined;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(measure, 140);
  });
}
