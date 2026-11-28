# Cinematic Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the heyshaun.fr homepage and shared chrome as the "short film" design agreed in the mockup, while keeping all existing copy, data and the gallery page.

**Architecture:** Scroll and layout maths live in small pure TypeScript modules under `apps/portfolio/src/scripts/cinema/`, unit-tested with Node's built-in test runner. One DOM scroll engine (`engine.ts`) drives every scroll-linked transform from cached measurements. Each Astro section owns its markup and CSS and subscribes to the engine for its own per-frame work. Browser behaviour is checked by a Playwright smoke suite that drives the installed Chrome against the built `dist/client`.

**Tech Stack:** Astro 7 (static, Cloudflare adapter), TypeScript in Astro `<script>` modules, vanilla CSS with `@layer`, Node 26 `node --test` with native type stripping, `playwright-core` (dev only, `channel: "chrome"`).

**Spec:** [docs/superpowers/specs/2026-11-28-cinematic-redesign-design.md](../specs/2026-11-28-cinematic-redesign-design.md). The visual reference is [docs/superpowers/specs/2026-11-28-cinematic-redesign-mockup.html](../specs/2026-11-28-cinematic-redesign-mockup.html). When a step says "port from the mockup", copy the named CSS rules or JS logic from that file and rename variables using the token mapping below.

## Global Constraints

- Work on branch `feat/cinematic-redesign`, created from `perf/site-speed-and-cleanup`, which is 11 commits ahead of `main` and not merged yet. All paths below are relative to the repo root.
- Runtime: Node 26.12.1 (`.nvmrc`) and pnpm 11. Do not add runtime dependencies. The only new dev dependency is `playwright-core@1.56.1`, in `apps/portfolio`.
- Copy: every existing string comes word for word from `packages/utils/translations/{en,fr}.json` and `apps/portfolio/src/data/EventsData.json`. New strings are exactly the spec's "New copy" table, added to **both** `en.json` and `fr.json` in the task that first uses them.
- Pure modules (`math`, `poses`, `stars`, `hero-layout`, `hero-camera`, `globe`, `timeline`, `drift`, `finale` in `src/scripts/cinema/`) must not touch the DOM and must run under Node type stripping. That means explicit `.ts` import extensions, `import type` for type-only imports, and no `enum`, `namespace` or constructor parameter properties.
- Theme: `<html data-theme>` is always set before first paint (see `BaseLayout.astro`). Style theme differences with `:global([data-theme="dark"]) …` / `:global([data-theme="light"]) …` and never with `prefers-color-scheme`. Scripts read the theme from `getComputedStyle(document.documentElement).getPropertyValue("--cine-is-dark").trim() === "1"`.
- Keep the section ids `hero`, `about`, `timeline`, `art` and `contact`, and the existing ids `site-nav`, `theme-toggle`, `mobile-theme-toggle`, `nav-toggle`, `mobile-menu`, `art-lightbox`, `lightbox-title`, `lb-prev`, `lb-next`, `lightbox-close` and `lightbox-backdrop`.
- Motion: only `engine.ts` listens to `scroll`. Animate only `transform`, `opacity`, `filter` and custom properties (the one exception is letter-spacing on chapter titles). Every other `requestAnimationFrame` loop stops when its element is off screen (`IntersectionObserver`) or `document.hidden`. With `prefers-reduced-motion: reduce`, every pinned or animated piece falls back as the spec describes.
- Layout: no horizontal page scroll at any viewport width ≥ 360px. The side gutter is `clamp(16px, 4vw, 40px)`.
- Mockup variable mapping: `--bg`→`--cine-bg`, `--fg`→`--color-text`, `--fg-2`→`--color-text-muted`, `--fg-3`→`--color-text-faint`, `--name`→`--cine-name`, `--violet/--cyan/--pink`→`--cine-violet/--cine-cyan/--cine-pink`, `--line/--line-2`→`--cine-line/--cine-line-2`, `--glow-v/-c/-p`→`--cine-glow-v/-c/-p`, `--flare/--flare-soft`→`--cine-flare/--cine-flare-soft`, `--dust`→`--cine-dust`, `--star`→`--cine-star`, `--letterbox`→`--cine-letterbox`, `--vignette`→`--cine-vignette`, `--planet-a/-b`→`--cine-planet-a/-b`, `--rim`→`--cine-rim`, `--year-stroke`→`--cine-year-stroke`, `--card-bg`→`--cine-card`, `--surface/--surface-2`→`--cine-surface/--cine-surface-2`, `--btn-bg/--btn-fg`→`--cine-btn-bg/--cine-btn-fg`, `--bar-bg`→`--cine-bar`, `--is-dark`→`--cine-is-dark`, `--f-display`→`--font-hero`, `--f-script`→`--font-script`, `--f-serif`→`--font-serif`, `--f-body`→`--font-body`. Drop the mockup's `--show-dark/--show-light` and use `[data-theme]` selectors instead.

## Review Focus

1. **Web fonts arrive after first layout.** The name, chapter and "Say hello!" fitting must be redone after `document.fonts.ready`, otherwise lines fitted with fallback metrics overflow or fall short. The check is "hero: both name lines fitted…" in Task 5, and "finale: Say hello! fits…" in Task 9.
2. **Theme toggled after load.** The hero must relayout (letterbox only in dark), the stars must clear in light, and the other portrait must show without errors. The check is "hero: theme toggle…" in Task 5.
3. **Viewport resized or rotated while the timeline is pinned.** The travel, the section height and the HUD must be recomputed with no sideways scroll. The check is "timeline: resizing mid-pin…" in Task 7.
4. **French copy at phone width.** Longer labels and "Coucou !" must not overflow, and "Coucou !" must never be split into a lone "!" line. The checks are the baseline smoke on `/fr/` at 390px in both themes (Task 1), the `sayLines` unit test, and the FR case of "finale: Say hello! fits…" (Task 9).
5. **Keyboard-only use of Drift and the lightbox.** Tab must reach front-lane cards only, Enter must open the lightbox, and Escape must close it and return focus. The check is "drift: keyboard…" in Task 8.

---

### Task 1: Test harness, shared maths and translation parity

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/math.ts`
- Test: `apps/portfolio/src/scripts/cinema/math.test.ts`
- Test: `apps/portfolio/src/i18n/translations.test.ts`
- Create: `apps/portfolio/tests/smoke/run.mjs`
- Create: `apps/portfolio/tests/smoke/checks/00-baseline.mjs`
- Modify: `apps/portfolio/package.json` (scripts `test`, `test:smoke`; devDependency `playwright-core@1.56.1`)
- Modify: `package.json` (root scripts `test` and `test:smoke`)

**Interfaces:**
- Produces, in `math.ts`: `clamp01(v: number): number`, `easeOutCubic(t: number): number`, `smoothstep(a: number, b: number, v: number): number`, `fitFontSize(widthAt100px: number, target: number): number`, `gutter(vw: number): number` and `heroNameWidth(vw: number): number`.
- Produces the smoke `ctx` (see Step 6). Every later check module default-exports `Array<{ name: string; run(ctx): Promise<void> }>`.

- [ ] **Step 1: Write the failing tests**

```ts
// apps/portfolio/src/scripts/cinema/math.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { clamp01, easeOutCubic, smoothstep, fitFontSize, gutter, heroNameWidth } from "./math.ts";

test("clamp01", () => { assert.equal(clamp01(-1), 0); assert.equal(clamp01(0.4), 0.4); assert.equal(clamp01(3), 1); });
test("easeOutCubic", () => { assert.equal(easeOutCubic(0), 0); assert.equal(easeOutCubic(1), 1); assert.equal(easeOutCubic(0.5), 0.875); });
test("smoothstep", () => {
  assert.equal(smoothstep(0.25, 0.75, 0), 0); assert.equal(smoothstep(0.25, 0.75, 0.5), 0.5); assert.equal(smoothstep(0.25, 0.75, 1), 1);
});
test("fitFontSize scales the 100px measurement to the target width", () => assert.equal(fitFontSize(500, 1160), 232));
test("gutter and heroNameWidth", () => {
  assert.equal(gutter(390), 16); assert.equal(gutter(1440), 40);
  assert.equal(heroNameWidth(390), 358); assert.equal(heroNameWidth(1440), 1160);
});
```

```ts
// apps/portfolio/src/i18n/translations.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import en from "@heyshaun/utils/translations/en.json" with { type: "json" };
import fr from "@heyshaun/utils/translations/fr.json" with { type: "json" };

const keys = (o: object, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();
test("en.json and fr.json have exactly the same keys", () => assert.deepEqual(keys(fr), keys(en)));
```

- [ ] **Step 2: Add the scripts, then run the tests to verify they fail**

In `apps/portfolio/package.json` add `"test": "node --test \"src/**/*.test.ts\""` and `"test:smoke": "node tests/smoke/run.mjs"`, then run `pnpm --filter @heyshaun/portfolio add -D playwright-core@1.56.1`. In the root `package.json` add `"test": "pnpm --filter @heyshaun/portfolio test"` and `"test:smoke": "pnpm build && pnpm --filter @heyshaun/portfolio test:smoke"`.

Run: `pnpm test`
Expected: `math.test.ts` FAILS with `ERR_MODULE_NOT_FOUND` for `./math.ts`. `translations.test.ts` PASSES. If it fails, the key mismatch already exists: stop and report it.

- [ ] **Step 3: Implement `math.ts`**

`gutter(vw) = max(16, min(40, vw * 0.04))`, `heroNameWidth(vw) = min(1160, vw - 2 * gutter(vw))`, `easeOutCubic(t) = 1 - (1 - t)^3`, `smoothstep` is the standard Hermite curve on `clamp01((v - a) / (b - a))`, and `fitFontSize = 100 * target / widthAt100px`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: all tests PASS.

- [ ] **Step 5: Write the baseline smoke checks**

```js
// apps/portfolio/tests/smoke/checks/00-baseline.mjs
const PAGES = ["/en/", "/fr/", "/en/shaun-ai-gallery/", "/en/credits/", "/en/legal-notice/", "/404.html"];
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
export default PAGES.flatMap((path) => VIEWPORTS.flatMap((vp) => ["dark", "light"].map((theme) => ({
  name: `${path} ${vp.width}px ${theme}: loads without errors and never scrolls sideways`,
  run: async ({ open, scrollThrough, assertNoOverflow, assert }) => {
    const { page, errors } = await open(path, { ...vp, theme });
    await scrollThrough(page);
    await assertNoOverflow(page);
    assert.deepEqual(errors, []);
  },
}))));
```

- [ ] **Step 6: Implement `tests/smoke/run.mjs`**

The script serves `apps/portfolio/dist/client` on a free port with `node:http`. `/` and any path ending in `/` serve that folder's `index.html`, other paths serve the file, and a missing file serves `404.html` with status 404 (Content-Type from the extension). It launches `chromium.launch({ channel: "chrome" })` from `playwright-core`, then imports every `./checks/*.mjs` sorted by filename and runs every check in order. It prints `✓ name` or `✗ name — message`, closes each check's contexts, and exits 1 if any check failed. The `ctx` it passes:

```js
// ctx passed to every check
{
  assert,                       // node:assert/strict
  open(path, { width = 1440, height = 900, theme = "dark", reducedMotion = "no-preference" } = {}),
  //  → Promise<{ page, errors }>. New browser context per call (viewport, reducedMotion);
  //    addInitScript sets localStorage "theme" = theme; errors collects pageerror messages and
  //    console "error" texts, ignoring any containing "favicon"; resolves after "load",
  //    document.fonts.ready and two animation frames.
  scrollTo(page, y),            // window.scrollTo({ top: y, behavior: "instant" }) then two animation frames
  scrollThrough(page),          // 0 → bottom in steps of 0.8 × innerHeight (two frames each), then back to 0
  assertNoOverflow(page),       // asserts documentElement.scrollWidth <= innerWidth + 0.5, message shows both
}
```

- [ ] **Step 7: Run the smoke suite against the current site**

Run: `pnpm test:smoke`
Expected: all 24 baseline checks PASS on the current design. If one fails, stop and report it: it is a pre-existing problem for Shaun to decide on, not something to fix in this task.

- [ ] **Step 8: Commit**

```bash
git add apps/portfolio/src/scripts/cinema apps/portfolio/src/i18n/translations.test.ts apps/portfolio/tests apps/portfolio/package.json package.json pnpm-lock.yaml
git commit -m "test: add unit and browser smoke harness for the redesign"
```

---

### Task 2: Tokens, fonts and ambient background

**Files:**
- Modify: `apps/portfolio/astro.config.mjs` (fonts)
- Modify: `apps/portfolio/src/styles/global.css` (tokens, body, `code, pre`, remove `.ambient-*`)
- Modify: `apps/portfolio/src/layouts/BaseLayout.astro` (font tags, ambient markup, remove the background-parallax script)
- Rewrite: `apps/portfolio/src/components/BackgroundCanvas.astro`
- Create: `apps/portfolio/src/scripts/cinema/stars.ts`
- Test: `apps/portfolio/src/scripts/cinema/stars.test.ts`, `apps/portfolio/tests/smoke/checks/10-ambient.mjs`

**Interfaces:**
- Consumes `clamp01` (Task 1).
- Produces, in `stars.ts`: `interface Star { x: number; y: number; r: number; a: number; s: number; p: number; d: number }`, `makeStars(w: number, h: number, rand?: () => number): Star[]` and `starScreenY(star: Pick<Star, "y" | "d">, scrollY: number, h: number): number`.
- Produces the CSS tokens `--cine-*` (the spec's table, plus `--cine-surface`, `--cine-surface-2`, `--cine-btn-bg`, `--cine-btn-fg` and `--cine-bar`, with the values the mockup gives `--surface`, `--surface-2`, `--btn-bg`, `--btn-fg` and `--bar-bg`), and the font variable `--font-serif`.
- Produces the DOM ids `bg-stars` (canvas) and the class `.sky` (fixed ambient wrapper with `.neb.n1/.n2/.n3` and `.vignette`), plus `.grain`.

- [ ] **Step 1: Write the failing unit test**

```ts
// apps/portfolio/src/scripts/cinema/stars.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeStars, starScreenY } from "./stars.ts";

test("one star per 4000px², rounded", () => assert.equal(makeStars(1440, 900).length, 324));
test("8% of stars are big: rand below 0.08 makes a big, faster-parallax star", () => {
  const s = makeStars(100, 80, () => 0.05);
  assert.equal(s.length, 2);
  for (const star of s) { assert.equal(star.d, 0.08); assert.ok(star.r >= 0.9 && star.r <= 1.6); }
});
test("screen y wraps inside the viewport", () => {
  assert.equal(starScreenY({ y: 10, d: 0.1 }, 200, 100), 90);
  assert.equal(starScreenY({ y: 50, d: 0.02 }, 0, 100), 50);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./stars.ts`.

- [ ] **Step 3: Implement `stars.ts`**

Port `makeStars` from the mockup without the canvas code: `big = rand() < 0.08`, `r = big ? 0.9 + rand() * 0.7 : 0.35 + rand() * 0.55`, `a = 0.25 + rand() * 0.6`, `s = 0.3 + rand() * 1.4`, `p = rand() * 6.28`, `d = big ? 0.08 : 0.015 + rand() * 0.03`. `starScreenY` returns `((y - scrollY * d) % h + h) % h`.

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Change fonts and tokens**

- In `astro.config.mjs`, remove the `Press Start 2P` entry (`--font-code`). Add Cormorant Garamond: `cssVariable: '--font-serif'`, `weights: ['400 600']`, `styles: ['normal', 'italic']`, fallbacks `['Garamond', 'Times New Roman', 'serif']`.
- In `BaseLayout.astro`, replace `<Font cssVariable="--font-code" />` with `<Font cssVariable="--font-serif" />`.
- In `global.css`, add the `--cine-*` tokens to the dark block (`[data-theme="dark"], :root:not([data-theme="light"])`) and the light block (`[data-theme="light"]`) with the spec's values. Set `body { background-color: var(--cine-bg); }`. Set `code, pre` to `font-family: ui-monospace, SFMono-Regular, Menlo, monospace`. Delete the `.ambient-bg`, `.ambient-orb`, `.orb-1…4` and `.ambient-grid` rules and their reduced-motion block. Add the 22px dot grid on `body` in light only (port the mockup's `body` background-image, using `rgba(40, 36, 80, 0.12)`).

`Hero.astro` and `Timeline.astro` still reference `--font-code` until Tasks 5 and 7. Their monospace fallback in the meantime is expected.

- [ ] **Step 6: Rewrite the ambient layers**

- `BackgroundCanvas.astro` renders `<div class="sky" aria-hidden="true"><canvas id="bg-stars"></canvas><div class="neb n1"></div><div class="neb n2"></div><div class="neb n3"></div><div class="vignette"></div></div><div class="grain" aria-hidden="true"></div>`. Port the `.sky`, `#stars` (now `#bg-stars`), `.neb.*`, `.vignette` and `.grain` CSS from the mockup.
- Its script sizes the canvas to the viewport (DPR capped at 2) and builds stars with `makeStars`. It draws every star at `starScreenY(star, scrollY, h)` with alpha `a × (0.6 + 0.4 × sin(t × 0.001 × s + p))` in `rgba(var(--cine-star), alpha)`. In light theme it only clears. It redraws at most every 50ms while `!document.hidden`, rebuilds on resize (debounced 140ms), and redraws immediately when `data-theme` changes (`MutationObserver` on `<html>`). With reduced motion it draws once and on each scroll, with no twinkle.
- In `BaseLayout.astro`, delete the `#ambient-bg` block and the "High-Performance Background Parallax" half of the script. Keep the reveal observer and the off-screen observer, which `ArtGallery` still uses.

- [ ] **Step 7: Write the ambient smoke check**

```js
// apps/portfolio/tests/smoke/checks/10-ambient.mjs
const litPixels = (page) => page.evaluate(() => {
  const c = document.getElementById("bg-stars"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n;
});
export default [
  { name: "ambient: stars draw in dark and the canvas is empty in light", run: async ({ open, assert }) => {
    assert.ok((await litPixels((await open("/en/", { theme: "dark" })).page)) > 50);
    assert.equal(await litPixels((await open("/en/", { theme: "light" })).page), 0);
  } },
  { name: "ambient: the serif font token is Cormorant Garamond", run: async ({ open, assert }) => {
    const { page } = await open("/en/");
    assert.match(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--font-serif")), /Cormorant/);
  } },
];
```

- [ ] **Step 8: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS, including the 24 baseline checks.

- [ ] **Step 9: Commit**

```bash
git add apps/portfolio
git commit -m "feat(design): cinematic tokens, Cormorant Garamond and starfield background"
```

---

### Task 3: Scroll engine and chapter cards

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/poses.ts`, `apps/portfolio/src/scripts/cinema/engine.ts`
- Create: `apps/portfolio/src/components/cinema/Chapter.astro`
- Test: `apps/portfolio/src/scripts/cinema/poses.test.ts`, `apps/portfolio/tests/smoke/checks/20-chapters.mjs`
- Modify: `apps/portfolio/src/layouts/BaseLayout.astro` (call `initCinema()`)
- Modify: `apps/portfolio/src/components/sections/About.astro`, `Timeline.astro`, `AiArt.astro` (swap each section header for `<Chapter>`, keeping the rest unchanged for now)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`chapter.one/two/three`, `about.chapter_title`, `timeline.chapter_title`)

**Interfaces:**
- Consumes `clamp01` and `easeOutCubic` (Task 1).
- Produces, in `poses.ts`: `interface ChapterPose { z: number; rotX: number; blur: number; opacity: number; letterSpacing: number }`, `chapterPose(top: number, vh: number): ChapterPose`, `interface RisePose { y: number; z: number; rotX: number; opacity: number; atRest: boolean }`, `risePose(top: number, vh: number): RisePose`, `parallaxY(top: number, height: number, vh: number, speed: number): number` and `planetRise(top: number, vh: number): number`.
- Produces, in `engine.ts`: `reducedMotion: boolean`, `type FrameFn = (scrollY: number, vh: number) => void`, `onFrame(fn: FrameFn): void`, `onMeasure(fn: () => void): void`, `docTop(el: Element): number` and `initCinema(): void`.
- Produces `Chapter.astro` with props `{ kicker: string; title: string; outline?: string; headingId: string }`. It renders `<header class="chapter">`, `<p class="ch-kicker">{kicker}</p>` and `<h2 id={headingId} class="ch-title" data-chapter>{title}{outline && <span class="o">{outline}</span>}</h2>`.
- DOM contract: `[data-chapter]`, `[data-rise]` and `[data-par="<speed>"]` are driven by the engine. Any element can opt in.

- [ ] **Step 1: Write the failing unit test**

```ts
// apps/portfolio/src/scripts/cinema/poses.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { chapterPose, risePose, parallaxY, planetRise } from "./poses.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
test("chapter waits deep and blurred below the fold", () => {
  const p = chapterPose(900, 900);
  near(p.z, -340); near(p.rotX, 30); near(p.blur, 10); near(p.opacity, 0.08); near(p.letterSpacing, 0.22);
});
test("chapter is at rest once its top reaches 38% of the viewport", () => {
  const p = chapterPose(342, 900);
  near(p.z, 0); near(p.rotX, 0); near(p.blur, 0); near(p.opacity, 1); near(p.letterSpacing, 0);
});
test("chapter keeps flying toward the camera as it leaves", () => {
  const p = chapterPose(-405, 900);
  near(p.z, 160); near(p.rotX, -8); near(p.blur, 4); near(p.opacity, 0.15);
});
test("rise pose", () => {
  assert.deepEqual(risePose(900, 900), { y: 70, z: -160, rotX: 12, opacity: 0.12, atRest: false });
  assert.deepEqual(risePose(495, 900), { y: 0, z: 0, rotX: 0, opacity: 1, atRest: true });
});
test("parallax and planet", () => {
  assert.equal(parallaxY(1000, 200, 900, 0.1), -65);
  assert.equal(planetRise(900, 900), 180);
  assert.equal(planetRise(135, 900), 0);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./poses.ts`.

- [ ] **Step 3: Implement `poses.ts`**

Use exactly these formulas, with `e = easeOutCubic`:

```ts
// chapterPose: t = e(clamp01((vh - top) / (vh * 0.62))), out = clamp01((vh * 0.1 - top) / (vh * 0.55))
//   z = -(1 - t) * 340 + out * 160; rotX = (1 - t) * 30 - out * 8; blur = (1 - t) * 10 + out * 4
//   opacity = Math.min(1, 0.08 + t) * (1 - out * 0.85); letterSpacing = (1 - t) * 0.22   (em)
// risePose: t = e(clamp01((vh - top) / (vh * 0.45)))
//   y = (1 - t) * 70; z = -(1 - t) * 160; rotX = (1 - t) * 12; opacity = 0.12 + 0.88 * t; atRest = t >= 0.999
//   (when atRest, return exactly 0 / 0 / 0 / 1)
// parallaxY = -(top + height / 2 - vh / 2) * speed
// planetRise = (1 - e(clamp01((vh - top) / (vh * 0.85)))) * 180
```

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Implement `engine.ts` and mount it**

- `initCinema()` is idempotent. It schedules the first `measure()` on the next animation frame, so section modules that run after it can register first. It re-measures on `resize` (debounced 140ms) and once after `document.fonts.ready`. It adds one passive `scroll` listener that coalesces into a single `requestAnimationFrame(frame)`.
- `measure()` runs every `onMeasure` callback first, because sections set heights there. It then clears the inline `transform` of every `[data-chapter]`, `[data-rise]` and `[data-par]` element, caches `{ el, top: docTop(el), h: offsetHeight, speed }`, and calls `frame()`.
- `frame()`: unless `reducedMotion`, it applies `chapterPose` as `transform: perspective(900px) translateZ(z px) rotateX(rotX deg)`, `filter` (`none` when blur < 0.01), `opacity` and `--ls: <letterSpacing>em`. It applies `risePose` as `transform: none` when `atRest`, otherwise `perspective(1200px) translate3d(0, y px, z px) rotateX(rotX deg)` plus `opacity`. It applies `parallaxY` as `translate3d(0, y px, 0)`. Then it calls every `onFrame(scrollY, innerHeight)` callback. These run in reduced motion too.
- In `BaseLayout.astro`'s module script, call `import { initCinema } from "../scripts/cinema/engine.ts"; initCinema();`.

- [ ] **Step 6: Add `Chapter.astro` and use it**

Port the `.chapter`, `.ch-kicker` (hairlines via `::before`/`::after`) and `.ch-title` (`letter-spacing: var(--ls)`, `.o` outline) CSS from the mockup, including `overflow-x: clip` on `.chapter`. Add `html { scroll-padding-top: 80px; }` to `global.css`. Add the translation keys from the spec: `chapter.one/two/three`, `about.chapter_title` and `timeline.chapter_title`. In `About.astro`, replace the `.about-header` block with `<Chapter kicker={t.chapter.one} title={t.about.chapter_title} headingId="about-heading" />`. Do the same in `Timeline.astro` (`chapter.two`, `timeline.chapter_title`, `timeline-heading`) and `AiArt.astro`, but only when `isHomepage` (`chapter.three`, `title="Shaun"`, `outline=".AI"`, `art-heading`).

- [ ] **Step 7: Write the chapter smoke check**

```js
// apps/portfolio/tests/smoke/checks/20-chapters.mjs
const pose = (page) => page.evaluate(() => { const s = getComputedStyle(document.getElementById("about-heading")); return { o: +s.opacity, f: s.filter }; });
export default [
  { name: "chapters: title waits blurred below the fold and is at rest once in view", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/");
    const top = await page.evaluate(() => document.getElementById("about-heading").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top - 900 + 10);
    const below = await pose(page); assert.ok(below.o < 0.2 && below.f.includes("blur"), JSON.stringify(below));
    await scrollTo(page, top - 900 * 0.3);
    assert.deepEqual(await pose(page), { o: 1, f: "none" });
  } },
  { name: "chapters: reduced motion leaves titles at rest", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" });
    assert.deepEqual(await pose(page), { o: 1, f: "none" });
  } },
];
```

- [ ] **Step 8: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 9: Commit**

```bash
git add apps/portfolio packages/utils/translations
git commit -m "feat(motion): shared scroll engine and chapter title cards"
```

---

### Task 4: Floating navigation

**Files:**
- Modify: `apps/portfolio/src/components/Nav.astro` (markup, styles, script)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`nav.about`, `nav.timeline`, `nav.art` new values)
- Test: `apps/portfolio/tests/smoke/checks/30-nav.mjs`

**Interfaces:**
- Consumes `onFrame` (Task 3).
- Produces `#site-nav.is-scrolled` while `scrollY > 40`, and the desktop links `a.nav-link[data-section]` with `<i>` numerals `I`, `II` and `III` (none for Contact) and `.is-active` on the section in view. All existing ids are kept (see Global Constraints).

- [ ] **Step 1: Write the failing smoke check**

```js
// apps/portfolio/tests/smoke/checks/30-nav.mjs
export default [
  { name: "nav: glass after 40px and the active link follows the section", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/");
    assert.equal(await page.$eval("#site-nav", (n) => n.classList.contains("is-scrolled")), false);
    await scrollTo(page, 200);
    assert.equal(await page.$eval("#site-nav", (n) => n.classList.contains("is-scrolled")), true);
    const top = await page.evaluate(() => document.getElementById("timeline").getBoundingClientRect().top + scrollY);
    await scrollTo(page, top + 200); await page.waitForTimeout(150);
    assert.equal(await page.$eval("a.nav-link.is-active", (a) => a.dataset.section), "timeline");
    assert.deepEqual(await page.$$eval("a.nav-link i", (is) => is.map((i) => i.textContent)), ["I", "II", "III"]);
  } },
  { name: "nav: phone menu opens and closes after picking a link", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { width: 390, height: 844 });
    await page.click("#nav-toggle");
    assert.equal(await page.$eval("#mobile-menu", (m) => m.hidden), false);
    await page.click('#mobile-menu a[data-section="about"]'); await page.waitForTimeout(150);
    assert.equal(await page.$eval("#mobile-menu", (m) => m.hidden), true);
  } },
];
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: the "glass…" check FAILS because `is-scrolled` never appears.

- [ ] **Step 3: Implement the nav**

Remove the side rail (`aside.side-menu`) and the `01–04` numbering. Put the logo, the centred desktop `ul.links` with `a.nav-link`, and the existing language pill plus theme toggle in one `.bar`, porting the mockup's `.topbar`, `.bar`, `.links`, `.seg` and `.icon-btn` rules. The bar is transparent at rest and gets `--cine-bar` plus backdrop blur under `#site-nav.is-scrolled .bar`. Below `48em`, hide `.links` and show the existing `#nav-toggle` and `#mobile-menu`, restyled as a glass dropdown under the bar. Script: use `onFrame((y) => nav.classList.toggle("is-scrolled", y > 40))`, and an `IntersectionObserver` (`rootMargin: "-45% 0px -50% 0px"`) over `#about`, `#timeline`, `#art` and `#contact` that toggles `.is-active`. Keep the theme toggle, mobile menu and logo glitch code. Update `nav.about/timeline/art` to the spec's values in both languages.

- [ ] **Step 4: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS, including the baseline overflow checks at 390px in FR.

- [ ] **Step 5: Commit**

```bash
git add apps/portfolio packages/utils/translations
git commit -m "feat(nav): floating chapter navigation"
```

---

### Task 5: Opening titles (hero)

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/hero-layout.ts`, `apps/portfolio/src/scripts/cinema/hero-camera.ts`
- Rewrite: `apps/portfolio/src/components/sections/Hero.astro` (keep the frontmatter `getImage` and the `define:vars` preload script; replace the markup, styles and script)
- Test: `hero-layout.test.ts`, `hero-camera.test.ts` (same folder), `apps/portfolio/tests/smoke/checks/40-hero.mjs`

**Interfaces:**
- Consumes `heroNameWidth`, `fitFontSize`, `clamp01`, `easeOutCubic` and `smoothstep` (Task 1), plus `onFrame`, `onMeasure`, `docTop` and `reducedMotion` (Task 3).
- Produces, in `hero-layout.ts`: `interface HeroLayoutInput { fw: number; fh: number; h1: number; h2: number; billingH: number; lbH: number }`, `interface HeroLayout { W: number; x0: number; Y0: number; line2Top: number; PH: number; portLeft: number; portTop: number; haloSize: number; haloLeft: number; haloTop: number; flareTop: number }` and `heroLayout(i: HeroLayoutInput): HeroLayout`.
- Produces, in `hero-camera.ts`: `interface HeroCamera { rigZ: number; rotX: number; rotY: number; frontOpacity: number; backOpacity: number; dustOpacity: number; billingOpacity: number; billingY: number; letterbox: number; fade: number }`, `heroCamera(p: number, mx: number, my: number, lbMax: number): HeroCamera` and `heroProgress(scrollY: number, heroTop: number, heroH: number, vh: number): number`.
- Produces the DOM: `#hero` (175svh) > `#hero-pin` (sticky). Inside: `.hero-lb` ×2, `#hero-fade`, `.scene` > `#hero-rig` > layers `[data-z]` (`#hero-ly-far` −520 with `#hero-halo` and `#hero-flare`, `#hero-ly-back` −170 with `#hero-w1 > span` "Shaun", `#hero-ly-port` 0 with `#hero-port` holding both portraits, `#hero-ly-front` +150 with `#hero-hey` and `#hero-w2 > span` "Fischmann", `#hero-ly-dust` +340 with `canvas#hero-dust`). Then `#hero-billing` and the `.cue`. The visually hidden `<h1>` is "Shaun Fischmann".

- [ ] **Step 1: Write the failing unit tests**

```ts
// hero-layout.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { heroLayout } from "./hero-layout.ts";
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

test("desktop 1440×900", () => {
  const l = heroLayout({ fw: 1440, fh: 900, h1: 186, h2: 106, billingH: 150, lbH: 50 });
  near(l.W, 1160); near(l.x0, 140); near(l.PH, 566.44); near(l.Y0, 283.8872); near(l.line2Top, 476.2472);
  near(l.portLeft, 433.9478); near(l.portTop, 61.1224); near(l.flareTop, 219.7256); near(l.haloSize, 764.694);
});
test("phone 390×844: the portrait grows and sits above the name", () => {
  const l = heroLayout({ fw: 390, fh: 844, h1: 58, h2: 33, billingH: 290, lbH: 46 });
  near(l.W, 358); near(l.x0, 16); near(l.PH, 370.5); near(l.Y0, 318.81); near(l.portTop, 70.93);
});
```

```ts
// hero-camera.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { heroCamera, heroProgress } from "./hero-camera.ts";

test("at rest", () => assert.deepEqual(heroCamera(0, 0, 0, 50), {
  rigZ: 0, rotX: 0, rotY: 0, frontOpacity: 1, backOpacity: 1, dustOpacity: 1, billingOpacity: 1, billingY: 0, letterbox: 50, fade: 0 }));
test("end of the push-in", () => {
  const c = heroCamera(1, 1, -1, 50);
  assert.equal(c.rigZ, 270); assert.ok(Math.abs(c.rotX - 8.2) < 1e-9); assert.equal(c.rotY, 5.5);
  assert.equal(c.frontOpacity, 0); assert.ok(Math.abs(c.backOpacity - 0.2) < 1e-9); assert.equal(c.dustOpacity, 0);
  assert.equal(c.billingOpacity, 0); assert.equal(c.billingY, -90); assert.equal(c.letterbox, 0); assert.ok(Math.abs(c.fade - 0.92) < 1e-9);
});
test("halfway: FISCHMANN half faded, billing gone, letterbox retracted, no fade yet", () => {
  const c = heroCamera(0.5, 0, 0, 50);
  assert.equal(c.rigZ, 236.25); assert.equal(c.frontOpacity, 0.5); assert.equal(c.billingOpacity, 0); assert.equal(c.letterbox, 0); assert.equal(c.fade, 0);
});
test("progress over the pinned distance", () => {
  assert.equal(heroProgress(0, 0, 1575, 900), 0); assert.equal(heroProgress(337.5, 0, 1575, 900), 0.5); assert.equal(heroProgress(2000, 0, 1575, 900), 1);
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for both modules.

- [ ] **Step 3: Implement both modules**

`heroLayout` (port the mockup's `layoutHero` arithmetic):

```ts
// W = heroNameWidth(fw); x0 = (fw - W) / 2; gap = h2 * 0.06; nameH = h1 + gap + h2
// billTop = fh - lbH - 26 - billingH; top = 78; bot = billTop - 18
// PHmax = max(nameH * 2.1, min(fw * 0.95, 520)); PH = max(nameH * 1.5, min((bot - top) * 0.98, PHmax))
// a = nameH - 0.84 * PH; b = nameH + 0.08 * PH; Y0 = max(top - a, (top + bot) / 2 - (a + b) / 2)
// line2Top = Y0 + h1 + gap; portLeft = fw / 2 - PH * 0.505; portTop = Y0 + b - PH
// haloSize = PH * 1.35; haloLeft = fw / 2 - haloSize / 2; haloTop = Y0 + a + PH * 0.32 - haloSize / 2; flareTop = Y0 + a + PH * 0.2
```

`heroCamera`: with `e = easeOutCubic(p)`, `rigZ = e * 270`, `rotX = -my * 3.2 + e * 5`, `rotY = mx * 5.5`, `frontOpacity = 1 - smoothstep(0.25, 0.75, p)`, `backOpacity = 1 - smoothstep(0.45, 1, p) * 0.8`, `dustOpacity = 1 - smoothstep(0.5, 1, p)`, `billingOpacity = 1 - clamp01(p * 2.4)`, `billingY = -p * 90`, `letterbox = lbMax * (1 - clamp01(p * 2.2))` and `fade = smoothstep(0.62, 1, p) * 0.92`. `heroProgress = clamp01((scrollY - heroTop) / max(1, heroH - vh))`.

- [ ] **Step 4: Run them to verify they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Write the failing hero smoke checks**

```js
// apps/portfolio/tests/smoke/checks/40-hero.mjs
export default [
  { name: "hero: both name lines fitted to the same width after fonts load", run: async ({ open, assert }) => {
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const { page } = await open("/en/", vp);
      const [a, b, target] = await page.evaluate(() => {
        const g = Math.max(16, Math.min(40, innerWidth * 0.04));
        return [document.querySelector("#hero-w1 span").offsetWidth, document.querySelector("#hero-w2 span").offsetWidth, Math.min(1160, innerWidth - 2 * g)];
      });
      assert.ok(Math.abs(a - target) <= 2 && Math.abs(b - target) <= 2, `${vp.width}: ${a}, ${b} vs ${target}`);
    }
  } },
  { name: "hero: the camera pushes in and FISCHMANN fades by the end of the pin", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/");
    await scrollTo(page, await page.evaluate(() => document.getElementById("hero").offsetHeight - innerHeight));
    await page.waitForTimeout(300);
    assert.ok(+(await page.$eval("#hero-ly-front", (e) => getComputedStyle(e).opacity)) < 0.05);
    assert.match(await page.$eval("#hero-rig", (e) => e.style.transform), /translateZ\(270/);
  } },
  { name: "hero: theme toggle shows the other portrait and drops the letterbox in light", run: async ({ open, assert }) => {
    const { page, errors } = await open("/en/", { theme: "dark" });
    assert.ok(await page.$eval(".hero-lb", (e) => e.offsetHeight) > 0);
    await page.click("#theme-toggle"); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
    assert.ok(await page.$eval("#hero-port .portrait-img--light", (i) => i.offsetWidth > 0 && i.complete));
    assert.equal(await page.$eval(".hero-lb", (e) => e.offsetHeight), 0);
    assert.deepEqual(errors, []);
  } },
  { name: "hero: reduced motion is a static full-height opening", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" });
    const [h, vh, t] = await page.evaluate(() => [document.getElementById("hero").offsetHeight, innerHeight, document.getElementById("hero-rig").style.transform]);
    assert.ok(Math.abs(h - vh) <= 1); assert.ok(t === "" || t === "none");
  } },
];
```

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: the four hero checks FAIL (`#hero-w1` and the others do not exist yet).

- [ ] **Step 6: Rewrite `Hero.astro`**

- Markup: as in Interfaces. `#hero-hey` is `t.hero.greeting`. The billing holds `<p class="tagline">` with `t.hero.title`, where the `&` is wrapped as `<b>&amp;</b>` (`set:html` on the title with `&` replaced). It also holds `<p class="sub" set:html={t.hero.subtitle} />`, `a.btn.btn--primary#hero-contact-btn` (`t.hero.cta_contact`, keep its jump-to-bottom handler), `a.btn.btn--ghost#hero-art-btn` (`t.hero.cta_gallery` → `/${lang}/shaun-ai-gallery/`) and the `.cue` ("Scroll"). Keep both `<img>`s with the existing `srcset`, `sizes`, `loading`, `fetchpriority` and classes `portrait-img--light/--dark`, plus the inline preload script and the "load other portrait near the toggle" code.
- CSS: port `.hero`, `.hero-pin`, `.letterbox` (now `.hero-lb`, background `--cine-letterbox`, height `var(--lb)`), `.hero-fade`, `.scene`, `.rig`, `.layer`, `.w`, `.hey`, `.port` (mask `#000 74% → transparent 97%`), `.halo`, `.flare`, `#dust`, `.billing` (`.sub` 15px muted, `strong` in `--color-text`), `.tagline` and `.cue` from the mockup. Show `.portrait-img--light` or `--dark` by `[data-theme]`. Under reduced motion, `.hero` is `100svh`. Delete the typing CSS and anything using `--font-code`.
- Script: set each layer's static `transform = translateZ(z px) scale((1000 - z) / 1000)` from `data-z`. In `onMeasure`, fit both name spans with `fitFontSize(span.offsetWidth at 100px, heroNameWidth(fw))` (measure with `offsetWidth`, never `getBoundingClientRect`, because it is inside the 3D rig). Then call `heroLayout` and position `#hero-w1`, `#hero-w2`, `#hero-hey` (left `x0 + h1 × 0.06`, top `Y0 − hey.offsetHeight × 0.72`), `#hero-port`, `#hero-halo` and `#hero-flare`. Set `lbMax = isDark && !reducedMotion ? round(fh × 0.055) : 0`, and cache `docTop(#hero)` and its height. In `onFrame`, compute `p = heroProgress(...)` and apply `heroCamera(p, mx, my, lbMax)` to the rig, layer opacities, billing, `--lb` and `#hero-fade`. A pointermove on `#hero-pin` eases `mx`/`my` (lerp 0.06) in a rAF loop that stops when settled. Dust: port `makeDust`/`drawDust` from the mockup onto `#hero-dust`, drawn only while `#hero-pin` intersects, the tab is visible and motion is allowed. Re-run the layout on theme change (`MutationObserver` on `data-theme`). With reduced motion, skip the rig transforms and pointer easing.

- [ ] **Step 7: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/portfolio
git commit -m "feat(hero): 3D opening titles with camera push"
```

---

### Task 6: Chapter I, About with the skill globe

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/globe.ts`
- Rewrite: `apps/portfolio/src/components/sections/About.astro` (keep the frontmatter helpers `getSkillText`, `getSvgContent`, the lucide icon map and `skillsData`; replace the markup, styles and script)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`about.globe_hint`, `about.filter_all`, `about.stat_*`)
- Test: `apps/portfolio/src/scripts/cinema/globe.test.ts`, `apps/portfolio/tests/smoke/checks/50-about.mjs`

**Interfaces:**
- Consumes `Chapter` and `onMeasure`/`reducedMotion` (Task 3).
- Produces, in `globe.ts`: `interface Vec3 { x: number; y: number; z: number }`, `interface NodeProjection { x: number; y: number; scale: number; opacity: number; blur: number; depth: number }`, `fibonacciSphere(n: number): Vec3[]` and `projectNode(p: Vec3, ay: number, ax: number, R: number): NodeProjection`.
- Produces the DOM: `#about` > `Chapter` (headingId `about-heading`). Then `.about-grid`: `.about-copy[data-rise]` (`h3.bio-head` = `t.about.bio_heading` plus both Apimo logos linking to apimo.com, and `<p class="bio" set:html={t.about.bio_text} />`) and `.globe-col[data-rise]` (`#globe` with `.ring.r1/.r2` and `button.gn[data-cat][data-name][data-desc]` for each skill, `#globe-info`, and `button.chip[data-filter="all|tech|creative|hobby"]`). Then `.stats` with four `.stat[data-par]`.

- [ ] **Step 1: Write the failing unit test**

```ts
// globe.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fibonacciSphere, projectNode } from "./globe.ts";
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test("points sit on the unit sphere, first one near the top", () => {
  const pts = fibonacciSphere(29);
  assert.equal(pts.length, 29);
  for (const p of pts) near(Math.hypot(p.x, p.y, p.z), 1);
  near(pts[0].y, 1 - 1 / 29);
});
test("front node is big, opaque and sharp", () => {
  const n = projectNode({ x: 0, y: 0, z: 1 }, 0, 0, 100);
  near(n.x, 0); near(n.y, 0); near(n.scale, 1.39125); near(n.opacity, 1); near(n.blur, 0); near(n.depth, 1);
});
test("back node is small, dim and blurred", () => {
  const n = projectNode({ x: 0, y: 0, z: -1 }, 0, 0, 100);
  near(n.scale, (420 / 520) * 0.72); near(n.opacity, 0.42); near(n.blur, 1.92); near(n.depth, 0);
});
test("a quarter turn sends the +x node to the back", () => near(projectNode({ x: 1, y: 0, z: 0 }, Math.PI / 2, 0, 100).depth, 0));
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./globe.ts`.

- [ ] **Step 3: Implement `globe.ts`**

`fibonacciSphere`: `y = 1 − 2(i + 0.5)/n`, `r = √(1 − y²)`, `θ = i × 2.39996`, giving `{ x: cos θ · r, y, z: sin θ · r }`. `projectNode`: rotate around Y by `ay` (`x1 = x cos ay + z sin ay`, `z1 = −x sin ay + z cos ay`), then around X by `ax` (`y2 = y cos ax − z1 sin ax`, `z2 = y sin ax + z1 cos ax`). With `P = 4.2R`, `s = P / (P − z2·R)` and `t = (z2 + 1)/2`, return `x: x1·R·s`, `y: y2·R·s`, `scale: s(0.72 + 0.34t)`, `opacity: 0.42 + 0.58t`, `blur: t < 0.32 ? (0.32 − t)·6 : 0` and `depth: t`.

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Write the failing About smoke checks**

```js
// apps/portfolio/tests/smoke/checks/50-about.mjs
import { readFileSync } from "node:fs";
const SKILLS = JSON.parse(readFileSync(new URL("../../../src/data/SkillsData.json", import.meta.url)));
export default [
  { name: "about: the globe shows every skill and hover updates the info line", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/");
    await scrollTo(page, await page.evaluate(() => document.getElementById("globe").getBoundingClientRect().top + scrollY - 200));
    assert.equal(await page.$$eval("#globe .gn", (n) => n.length), SKILLS.length);
    const front = await page.evaluateHandle(() => [...document.querySelectorAll("#globe .gn")].sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0]);
    await front.hover();
    assert.ok((await page.textContent("#globe-info")).includes(await front.evaluate((n) => n.dataset.name)));
  } },
  { name: "about: a filter dims the other categories and a focused node updates the info line", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" });
    await page.click('[data-filter="tech"]'); await page.waitForTimeout(100);
    const ops = await page.$$eval("#globe .gn", (ns) => ns.map((n) => ({ cat: n.dataset.cat, o: +getComputedStyle(n).opacity })));
    assert.ok(ops.filter((n) => n.cat !== "tech").every((n) => n.o < 0.2));
    assert.ok(ops.filter((n) => n.cat === "tech").every((n) => n.o >= 0.4));
    await page.focus('#globe .gn[data-name="PHP"]');
    assert.match(await page.textContent("#globe-info"), /PHP/);
  } },
];
```

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: both About checks FAIL (`#globe` does not exist yet).

- [ ] **Step 6: Rewrite `About.astro`**

- Markup: as in Interfaces. Each `.gn` holds the raw SVG (`getSvgContent`) or the lucide icon. Its `aria-label` is "name: description" (description optional), `data-name`/`data-desc` come from `getSkillText`, `data-cat` is the lowercased category, `--brand` is `skill.color` if set, and `--s` is 58px for ids `php`, `api`, `crm` and `ai`, 52px for `mysql`, `symfony` and `languages`, and 46px for the rest. `#globe-info` defaults to `${t.about.heading}. ${t.about.globe_hint}`. The chips are `t.about.filter_all/filter_tech/filter_creative/filter_hobby`. The stats are `12+`, `60+`, `500+` and `4` with `data-par` `0.06`, `-0.03`, `0.09` and `-0.015`, and labels `t.about.stat_years/stat_api/stat_partners/stat_languages`. Add those keys (EN and FR from the spec).
- CSS: port `.about-grid`, `.bio-head`, `.about-copy p.bio`, `.globe`, `.globe::before`, `.ring`, `.gn` (colour `--color-text`, brand colour on hover and focus), `.globe-ui`, `.globe-info`, `.chips`/`.chip`, `.stats`, `.stat-n` (even ones outlined in `--cine-violet`) and `.stat .label` from the mockup. Below `56.25em` (900px) use one column, and two stats per row.
- Script: port the mockup's globe controller onto `projectNode`. Start at `ay = 0.6` and `ax = −0.32`, with `R = globe.clientWidth × 0.37`. Auto-spin eases toward 0.2 rad/s (lerp `dt × 1.6`), toward 0 while hovered, and is 0 under reduced motion. Dragging starts after a 4px threshold and captures the pointer: `ay += dx × 0.008`, `ax = clamp(ax − dy × 0.006, −1.2, 1.2)`. A filtered-out node's opacity is multiplied by 0.12. `zIndex = round(depth × 100)`. Pointerenter or focus on a node writes "**name** · description" to `#globe-info`. The rAF loop runs only while `#globe` intersects and the tab is visible. Delete the old constellation code and styles.

- [ ] **Step 7: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/portfolio packages/utils/translations
git commit -m "feat(about): chapter I with 3D skill globe and stats"
```

---

### Task 7: Chapter II, the journey dolly

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/timeline.ts`
- Rewrite: `apps/portfolio/src/components/sections/Timeline.astro` (keep the frontmatter date parsing, `getLinkLabels`, `getTimelineText` and image optimisation; replace the markup, styles and script)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`timeline.now`, `timeline.to_be_continued`, `timeline.cat_work`, `timeline.cat_milestone`)
- Test: `apps/portfolio/src/scripts/cinema/timeline.test.ts`, `apps/portfolio/tests/smoke/checks/60-timeline.mjs`

**Interfaces:**
- Consumes `Chapter`, `onMeasure`, `onFrame`, `docTop` and `reducedMotion` (Task 3).
- Produces, in `timeline.ts`: `interface CardPose { y: number; z: number; rotY: number; opacity: number; blur: number; brightness: number; hidden: boolean }`, `hzProgress(top: number, travel: number): number`, `cardPose(d: number, yOffset: number): CardPose`, `cardYOffset(index: number, isTitleCard: boolean): number`, `nearestCardIndex(centers: number[], x: number, vw: number): number`, `labelAt(labels: (string | null)[], index: number, previous: string): string` and `dateLabel(date: string, lang: string): string`.
- Produces the DOM: `#timeline` > `Chapter` (`timeline-heading`), then `#timeline-hz` > `.hz-pin#timeline-pin`. Inside the pin: `#timeline-yearwrap > #timeline-year`, `.hz-rail`, `#timeline-ticks`, `ol#timeline-track > li.card[data-cat][data-label][data-y]` and `.hz-hud` holding `#timeline-now` and `#timeline-fill`.

- [ ] **Step 1: Write the failing unit test**

```ts
// timeline.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { hzProgress, cardPose, cardYOffset, nearestCardIndex, labelAt, dateLabel } from "./timeline.ts";
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("progress", () => { assert.equal(hzProgress(0, 4000), 0); assert.equal(hzProgress(-2000, 4000), 0.5); assert.equal(hzProgress(-9000, 4000), 1); assert.equal(hzProgress(-10, 0), 0); });
test("centred card is flat and sharp", () => assert.deepEqual(cardPose(0, 30), { y: 30, z: 0, rotY: 0, opacity: 1, blur: 0, brightness: 1, hidden: false }));
test("card one half-viewport away turns, recedes and softens", () => {
  const p = cardPose(1, 30);
  near(p.y, 18); near(p.z, -280); near(p.rotY, 24); near(p.opacity, 0.6175); near(p.blur, 1.8); near(p.brightness, 0.8);
});
test("far card is clamped", () => {
  const p = cardPose(-2, -30);
  near(p.y, -18); near(p.z, -448); near(p.rotY, -36); near(p.opacity, 0); near(p.blur, 5); near(p.brightness, 0.3);
  assert.equal(cardPose(3, 0).hidden, true);
});
test("alternating offsets, title cards on the rail", () => { assert.equal(cardYOffset(0, true), 0); assert.equal(cardYOffset(1, false), -30); assert.equal(cardYOffset(2, false), 30); });
test("nearest card to the screen centre", () => assert.equal(nearestCardIndex([500, 1000, 1500], -400, 1200), 1));
test("label falls back to the previous one", () => { assert.equal(labelAt(["1993", null, "2013"], 1, "1993"), "1993"); assert.equal(labelAt(["1993", null, "2013"], 2, "1993"), "2013"); });
test("date labels", () => {
  assert.equal(dateLabel("2013-10", "en"), "October 2013"); assert.equal(dateLabel("2013-10", "fr"), "octobre 2013"); assert.equal(dateLabel("...", "en"), "· · ·");
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./timeline.ts`.

- [ ] **Step 3: Implement `timeline.ts`**

`cardPose`: with `ad = |d|` and `dc = clamp(d, −1.5, 1.5)`, it is `hidden` when `ad > 2.6`. Otherwise `y = yOffset × (1 − min(ad, 1) × 0.4)`, `z = −min(ad, 1.6) × 280`, `rotY = dc × 24`, `opacity = 1 − clamp01((ad − 0.55) × 0.85)`, `blur = ad > 0.6 ? min(5, (ad − 0.6) × 4.5) : 0` and `brightness = ad > 0.6 ? 1 − clamp01((ad − 0.6) × 0.5) : 1`. `hzProgress = travel > 0 ? clamp01(−top / travel) : 0`. `nearestCardIndex` minimises `|centers[i] + x − vw/2|`. `dateLabel` formats `YYYY-MM` with `Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" })` on the 1st of that month, and returns `"· · ·"` for anything else.

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Write the failing timeline smoke checks**

```js
// apps/portfolio/tests/smoke/checks/60-timeline.mjs
const geometry = (page) => page.evaluate(() => {
  const hz = document.getElementById("timeline-hz"), tr = document.getElementById("timeline-track");
  return { h: hz.offsetHeight, expect: tr.scrollWidth - innerWidth + innerHeight, top: hz.getBoundingClientRect().top + scrollY, travel: tr.scrollWidth - innerWidth };
});
export default [
  { name: "timeline: section height is the travel plus one viewport", run: async ({ open, assert }) => {
    const g = await geometry((await open("/en/")).page); assert.ok(Math.abs(g.h - g.expect) <= 2, JSON.stringify(g));
  } },
  { name: "timeline: scrolling moves the camera and the HUD through the years to Now", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/"); const g = await geometry(page);
    await scrollTo(page, g.top + g.travel / 2);
    assert.match(await page.$eval("#timeline-track", (t) => t.style.transform), /translate3d\(-\d/);
    assert.match(await page.textContent("#timeline-now"), /^\d{4}$/);
    await scrollTo(page, g.top + g.travel);
    assert.equal(await page.textContent("#timeline-now"), "Now");
  } },
  { name: "timeline: resizing mid-pin recomputes the travel", run: async ({ open, scrollTo, assertNoOverflow, assert }) => {
    const { page } = await open("/en/"); const g = await geometry(page);
    await scrollTo(page, g.top + g.travel / 2);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
    const g2 = await geometry(page); assert.ok(Math.abs(g2.h - g2.expect) <= 2, JSON.stringify(g2));
    await assertNoOverflow(page);
  } },
  { name: "timeline: reduced motion is a native horizontal scroller", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" });
    const r = await page.$eval("#timeline-pin", (p) => ({ pos: getComputedStyle(p).position, scrolls: p.scrollWidth > p.clientWidth }));
    assert.deepEqual(r, { pos: "relative", scrolls: true });
  } },
];
```

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: the four timeline checks FAIL (`#timeline-hz` does not exist yet).

- [ ] **Step 6: Rewrite `Timeline.astro`**

- Markup: `Chapter` (`t.chapter.two`, `t.timeline.chapter_title`). Cards follow the order of `EventsData.json`. Event 0 (born) is a `.title-card` (`dateLabel` as a label, `t.timeline[titleKey]` as `.tc-title`). Every other event is a `.card` holding an optional `figure.card-img` (existing optimised image and `imageAlt`), `.card-date` (`dateLabel` in Cormorant italic plus the category label `t.timeline.cat_work` or `cat_milestone` with a dot), `h3` (title), `p` (description), and `.card-meta` (links labelled by `getLinkLabels` as `↗ label`, then tags). After the events comes a final `.title-card` with label `t.timeline.now` and title `t.timeline.to_be_continued`. Each `li` gets `data-y = cardYOffset(i, isTitle)` and `data-label`, which is the event's year (`YYYY` from `date`), `null` (omitted) for `"..."`, or `t.timeline.now` for the final card. `data-cat` is `work` for category Work and `life` otherwise.
- CSS: port `.hz`, `.hz-pin`, `.hz-years` (now `#timeline-yearwrap`), `.hz-year` and `.is-swap`, `.hz-rail`, `.hz-ticks`, `.hz-track`, `.card*`, `.title-card`, `.ev-link`, `.tag` and `.hz-hud`/`.hz-now`/`.hz-bar` from the mockup. Under reduced motion: `.hz-pin` is `position: relative; height: auto; overflow-x: auto; scroll-snap-type: x mandatory`, `.card` gets `scroll-snap-align: center`, `.hz-track` is static, and the years and ticks are hidden. Delete the old SVG path and `--font-code` styles.
- Script: in `onMeasure` (skipped under reduced motion), clear the card transforms, `travel = track.scrollWidth − innerWidth`, set `hz.style.height = travel + innerHeight`, cache `centers[i] = offsetLeft + offsetWidth/2`, the `data-y` values and `labels`, and `hzTop = docTop(hz)`. In `onFrame`: compute `p = hzProgress(hzTop − scrollY, travel)` and `x = −p × travel`. Apply the track transform `translate3d(x px, −50%, 0)` and ticks `background-position-x: x × 0.8`. For each card apply `cardPose((centers[i] + x − vw/2)/(vw/2), y)` as `translate3d(0, y px, z px) rotateY(rotY deg)` plus opacity and filter (`opacity: 0` when hidden). Then `bi = nearestCardIndex`, `label = labelAt(labels, bi, current)`, `#timeline-now` = label, `#timeline-fill` width = `p × 100%`, and `#timeline-yearwrap` `translate3d((centers[bi] + x − vw/2) × 0.33 px, 0, 0)`. When the label changes, add `.is-swap` to `#timeline-year`, and after 230ms set its text and remove the class.

- [ ] **Step 7: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/portfolio packages/utils/translations
git commit -m "feat(timeline): chapter II pinned dolly through the years"
```

---

### Task 8: Chapter III, Drift, plus splitting the gallery

**Files:**
- Create: `apps/portfolio/src/lib/artworks.ts`
- Create: `apps/portfolio/src/components/art/ArtLightbox.astro`, `ArtGallery.astro`, `ArtDrift.astro`
- Create: `apps/portfolio/src/scripts/cinema/drift.ts`
- Delete: `apps/portfolio/src/components/sections/AiArt.astro`
- Modify: `apps/portfolio/src/pages/[lang]/index.astro` (use `ArtDrift`), `apps/portfolio/src/pages/[lang]/shaun-ai-gallery.astro` (use `ArtGallery`)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`art.drift_hint`)
- Test: `apps/portfolio/src/scripts/cinema/drift.test.ts`, `apps/portfolio/tests/smoke/checks/70-art.mjs`

**Interfaces:**
- Consumes `Chapter`, `onMeasure`, `onFrame`, `docTop` and `reducedMotion` (Task 3).
- Produces, in `artworks.ts`: `interface Artwork { id: string; title: string; src: string; lightboxSrc: string; width: number; height: number; lbWidth: number; lbHeight: number; orientation: "landscape" | "portrait" | "square"; aspectRatio: string; gradientIdx: number }` and `getArtworks(): Promise<Artwork[]>`. This is the old `AiArt` frontmatter steps 1–3, memoised at module scope.
- Produces `ArtLightbox.astro` with props `{ artworks: Artwork[]; t: Translations }`. It renders `<script type="application/json" id="artworks-json">` plus the existing lightbox markup and ids. It opens on `window` event `"artlightbox:open"` with `detail: { id: string; ids?: string[] }`. Prev/next follow `ids` when given, otherwise the JSON order. It remembers `document.activeElement` and restores focus when it closes (Escape, the close button or the backdrop).
- Produces, in `drift.ts`: `interface LaneParallax { sx: number; sy: number }`, `LANES: { back: LaneParallax; mid: LaneParallax; front: LaneParallax }` (= `{ back: { sx: 0.05, sy: 0.12 }, mid: { sx: 0.13, sy: 0.05 }, front: { sx: 0.28, sy: -0.05 } }`), `splitLanes<T>(items: T[]): { front: T[]; mid: T[]; back: T[] }`, `laneOffset(top: number, height: number, vh: number, lane: LaneParallax): { x: number; y: number }` and `tiltFor(u: number, v: number): { rx: number; ry: number }`.
- Produces the DOM: `section#art` > `Chapter` (`t.chapter.three`, title "Shaun", outline ".AI", `art-heading`) and `.ai-links` (Instagram button "@shaun.ai", primary `t.art.cta_more` → `/${lang}/shaun-ai-gallery/`). Then `#drift` > `.d-lane.back|mid|front` > `.d-row` > `button.d-card[data-id][aria-label="${t.art.aria_view} ${title}"]` (front cards also hold `span.glare`), and finally `.drift-foot` with `t.art.drift_hint`.

- [ ] **Step 1: Write the failing unit test**

```ts
// drift.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { LANES, splitLanes, laneOffset, tiltFor } from "./drift.ts";

test("artworks deal into front, mid and back lanes in turn", () =>
  assert.deepEqual(splitLanes([0, 1, 2, 3, 4, 5, 6]), { front: [0, 3, 6], mid: [1, 4], back: [2, 5] }));
test("front lane moves most with scroll", () => assert.deepEqual(laneOffset(1000, 600, 900, LANES.front), { x: 238, y: -42.5 }));
test("tilt follows the pointer", () => { assert.deepEqual(tiltFor(1, 0), { rx: 6, ry: 8 }); assert.deepEqual(tiltFor(0.5, 0.5), { rx: 0, ry: 0 }); });
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./drift.ts`.

- [ ] **Step 3: Implement `drift.ts`**

`splitLanes` deals index `i % 3 === 0` to front, `1` to mid and `2` to back. `laneOffset` computes `off = top + height/2 − vh/2` and returns `{ x: off × sx, y: off × sy }`. `tiltFor` returns `{ rx: (0.5 − v) × 12, ry: (u − 0.5) × 16 }`.

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Write the failing art smoke checks**

```js
// apps/portfolio/tests/smoke/checks/70-art.mjs
import { readdirSync } from "node:fs";
const ART_COUNT = readdirSync(new URL("../../../src/assets/art/", import.meta.url)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).length;
const toDrift = async (page, scrollTo) => scrollTo(page, await page.evaluate(() => document.getElementById("drift").getBoundingClientRect().top + scrollY - 150));
const lightboxOpen = (page) => page.$eval("#art-lightbox", (l) => !l.hidden);
export default [
  { name: "drift: three endless lanes that keep moving under the pointer", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/"); await toDrift(page, scrollTo);
    assert.equal(await page.$$eval("#drift .d-lane", (l) => l.length), 3);
    assert.ok(await page.$$eval("#drift .d-row", (rows) => rows.every((r) => r.scrollWidth >= 2 * innerWidth)));
    await page.hover("#drift .d-lane.front .d-card");
    assert.equal(await page.$eval("#drift .d-lane.front .d-row", (r) => getComputedStyle(r).animationPlayState), "running");
  } },
  { name: "drift: clicking a front card opens that artwork", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" }); await toDrift(page, scrollTo);
    const card = await page.$("#drift .d-lane.front .d-card");
    const label = await card.getAttribute("aria-label");
    await card.click();
    assert.equal(await lightboxOpen(page), true);
    assert.ok(label.endsWith(await page.textContent("#lightbox-title")));
    await page.keyboard.press("Escape");
    assert.equal(await lightboxOpen(page), false);
  } },
  { name: "drift: keyboard reaches front cards only, Enter opens, Escape returns focus", run: async ({ open, assert }) => {
    const { page } = await open("/en/", { reducedMotion: "reduce" });
    let lane = null;
    for (let i = 0; i < 120 && lane !== "front"; i++) {
      await page.keyboard.press("Tab");
      lane = await page.evaluate(() => document.activeElement.closest?.(".d-lane")?.classList[1] ?? null);
      assert.ok(lane === null || lane === "front", `focus reached the ${lane} lane`);
    }
    assert.equal(lane, "front");
    const id = await page.evaluate(() => document.activeElement.dataset.id);
    await page.keyboard.press("Enter"); assert.equal(await lightboxOpen(page), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), id);
  } },
  { name: "gallery page: the full grid and its lightbox still work", run: async ({ open, assert }) => {
    const { page } = await open("/en/shaun-ai-gallery/");
    assert.equal(await page.$$eval("#art-grid .art-item", (i) => i.length), ART_COUNT);
    await page.click("#art-grid .holo-card"); await page.waitForTimeout(400);
    assert.equal(await lightboxOpen(page), true);
  } },
];
```

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: the three drift checks FAIL (`#drift` does not exist yet). The gallery-page check PASSES.

- [ ] **Step 6: Split `AiArt.astro`**

- `lib/artworks.ts`: move the frontmatter's glob, metadata and `getImage` steps 1–3 here, unchanged, behind `getArtworks()`.
- `ArtLightbox.astro`: move the `#art-lightbox` markup, its styles (`.lightbox*`, `.lb-*`, the lightbox `.holo-glare` rules) and the lightbox half of the script (from `const lightbox = document.getElementById("art-lightbox")` through the `astro:before-swap` listener). Replace `activeArtworks` with the list resolved from the event's `ids`, and add the focus return.
- `ArtGallery.astro`: the remaining non-homepage path (back link, `section-tag`, `h1`, `section-sub`, the grid, the Fisher–Yates shuffle and the holo-card tilt script). A card click dispatches `artlightbox:open` with `{ id, ids }` in the current DOM order. It renders `<ArtLightbox>`. Delete the homepage sampling code.
- `ArtDrift.astro`: markup as in Interfaces, built from `splitLanes(await getArtworks())`. Each row renders its list twice. The second copy is `aria-hidden="true"` with `tabindex="-1"` on every card, and mid and back cards are always `tabindex="-1"`. Images use `art.src` with width and height, `loading="lazy"`. Port `.ai-links`, `.drift`, `.d-lane.*` (all three lanes positioned `left: -30%; right: -30%`), `.d-row` and the per-lane `--h/--g/--t`, opacity and blur, plus `@keyframes drift`, `.d-card`, `.glare` and `.drift-foot` from the mockup. **There is no hover pause rule.** Under reduced motion there is no animation and each `.d-lane` scrolls horizontally. Script: in `onMeasure`, cache `docTop(#drift)` and its height. In `onFrame` (unless reduced motion), set each lane's `transform` from `laneOffset(top − scrollY, h, vh, LANES[lane])`. A pointermove over a front card sets `--rx/--ry` from `tiltFor`, plus `--mx/--my`, and they clear on pointerout. A click or Enter on any card dispatches `artlightbox:open` with `{ id }`. It renders `<ArtLightbox>`. Add `art.drift_hint`.
- Pages: `[lang]/index.astro` renders `<ArtDrift lang t />` in place of `AiArt`, and `[lang]/shaun-ai-gallery.astro` renders `<ArtGallery lang t />`. Delete `AiArt.astro`.

- [ ] **Step 7: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add -A apps/portfolio packages/utils/translations
git commit -m "feat(art): chapter III Drift gallery; split gallery and lightbox"
```

---

### Task 9: Finale, say hello and end credits

**Files:**
- Create: `apps/portfolio/src/scripts/cinema/finale.ts`
- Rewrite: `apps/portfolio/src/components/sections/Contact.astro` (keep `contactEmail`, the `socials` SVGs and the copy-to-clipboard script; replace the markup and styles and remove the waves)
- Modify: `packages/utils/translations/en.json`, `fr.json` (`footer.credit_*`, `footer.credits_link`, `footer.back_to_opening`)
- Test: `apps/portfolio/src/scripts/cinema/finale.test.ts`, `apps/portfolio/tests/smoke/checks/80-finale.mjs`

**Interfaces:**
- Consumes `fitFontSize` (Task 1) and `onMeasure`, `onFrame`, `docTop` and `planetRise` (Task 3).
- Produces, in `finale.ts`: `sayLines(heading: string): string[]`. It splits at the first space only when both parts are longer than one character, otherwise it returns the whole heading as one line.
- Produces the DOM (shared footer on every page): `footer#contact.site-footer` > `.fin-inner` (`p.c-hey`, `h2#say[data-chapter]` with one `span` per line, `p.fin-sub[data-rise]`, `.mail` with `a#contact-email` and the copy button, and `.socials` with GitHub, LinkedIn and Instagram). Then `.horizon` > `#planet`, then `.credits` > `dl.roll` (4 rows) and `p.legal`.

- [ ] **Step 1: Write the failing unit test**

```ts
// finale.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { sayLines } from "./finale.ts";
test("two real words stack on phones", () => assert.deepEqual(sayLines("Say hello!"), ["Say", "hello!"]));
test("never leaves a lone punctuation line", () => assert.deepEqual(sayLines("Coucou !"), ["Coucou !"]));
test("single word", () => assert.deepEqual(sayLines("Hello"), ["Hello"]));
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./finale.ts`.

- [ ] **Step 3: Implement `sayLines`**

- [ ] **Step 4: Run it to verify it passes**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Write the failing finale smoke checks**

```js
// apps/portfolio/tests/smoke/checks/80-finale.mjs
export default [
  { name: "finale: Say hello! fits its column in EN and FR, desktop and phone", run: async ({ open, scrollTo, assert }) => {
    for (const path of ["/en/", "/fr/"]) for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const { page } = await open(path, vp);
      await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
      const [w, col] = await page.evaluate(() => {
        const say = document.getElementById("say"), p = getComputedStyle(say.parentElement);
        return [Math.max(say.offsetWidth, ...[...say.children].map((s) => s.offsetWidth)), say.parentElement.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight)];
      });
      assert.ok(w <= col + 1 && w >= col * 0.85, `${path} ${vp.width}: ${w} in ${col}`);
    }
  } },
  { name: "finale: end credits and legal links on every page", run: async ({ open, assert }) => {
    for (const path of ["/en/", "/en/credits/", "/en/legal-notice/", "/404.html", "/en/shaun-ai-gallery/"]) {
      const { page } = await open(path);
      assert.equal(await page.$$eval("#contact .credits .roll > div", (d) => d.length), 4, path);
      assert.ok(await page.$('#contact a[href$="/legal-notice/"]'), path);
    }
  } },
  { name: "finale: the planet has fully risen at the bottom of the page", run: async ({ open, scrollTo, assert }) => {
    const { page } = await open("/en/");
    await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
    assert.ok(Math.abs(parseFloat(await page.$eval("#planet", (p) => p.style.getPropertyValue("--py") || "0"))) <= 1);
  } },
];
```

Run: `pnpm build && pnpm --filter @heyshaun/portfolio test:smoke`
Expected: the three finale checks FAIL (`#say` does not exist yet).

- [ ] **Step 6: Rewrite `Contact.astro`**

- Markup: as in Interfaces. `p.c-hey` is `t.contact.tag` (Oleo), `#say` holds `sayLines(t.contact.heading)` as spans, and `.fin-sub` is `t.contact.sub`. The email pill is `mailto:${contactEmail}` with the copy button, keeping the existing copy logic. The socials are the existing GitHub and LinkedIn SVGs plus Instagram (raw `public/icons/instagram.svg`, linking to `https://www.instagram.com/shaun.ai/`). The credits `dl.roll` rows are: `footer.credit_written` → "Shaun Fischmann", `credit_vfx` → "Shaun.AI", `credit_built` → `credit_built_value`, and `credit_location` → `credit_location_value`. The `p.legal` line is `© {new Date().getFullYear()} Shaun Fischmann`, then `footer.legal_notice` → `/${lang}/legal-notice/`, `footer.credits_link` → `/${lang}/credits/`, and `footer.back_to_opening ↑` → `#hero` on the homepage or `/${lang}/#hero` elsewhere (detect via `Astro.url.pathname`). Add the footer keys (EN and FR).
- CSS: port `.finale` (as `#contact`), `.fin-inner`, `.c-hey`, `.say`, `.fin-sub`, `.mail`, `.socials`, `.horizon`, `.horizon::before`, `.planet` (`transform: translate(-50%, var(--py, 0px))`), `.credits`, `.roll` (right-aligned `dt` labels, Cormorant italic `dd`, stacked and centred below 48em) and `.legal` from the mockup. Delete the waves markup and CSS.
- Script: in `onMeasure`, fit `#say`. When `innerWidth < 640` and there are two spans, fit each span to the column width (`display: block`). Otherwise fit the whole `h2` to 96% of the column, measuring with `offsetWidth` against the column's content width (`clientWidth` minus padding). Cache `docTop(.horizon)`. In `onFrame`, set `#planet --py` to `planetRise(horizonTop − scrollY, vh)` (0 under reduced motion).

- [ ] **Step 7: Run everything**

Run: `pnpm test && pnpm test:smoke`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/portfolio packages/utils/translations
git commit -m "feat(footer): say hello finale with planet horizon and end credits"
```

---

### Task 10: Cleanup, docs and full verification

**Files:**
- Modify: `apps/portfolio/src/styles/global.css` (delete rules no component uses any more)
- Modify: `README.md` (features and tech list)
- Modify: `packages/utils/translations/en.json`, `fr.json` (only if a key is now unused everywhere)

- [ ] **Step 1: Remove dead code**

Run `grep -rn "<selector>" apps/portfolio/src` for each global rule you consider removing: `.gradient-text`, `.section-tag`, `.filter-group`, `.filter-btn`, `.glass-card`, `[data-reveal…]` and `--font-code`. Delete only what has zero remaining users (`ArtGallery`, credits, legal and 404 still use some). Delete translation keys only when `grep -rn "<key>" apps/portfolio/src` finds nothing, and remove them from both files so the parity test still passes.

- [ ] **Step 2: Update the README**

Update the Features section: cinematic chapters, 3D opening titles, Drift gallery, starfield and the fonts (Cormorant Garamond instead of Press Start 2P). Document `pnpm test` and `pnpm test:smoke`, noting that the smoke suite needs Google Chrome installed.

- [ ] **Step 3: Full verification**

Run: `pnpm test && pnpm test:smoke && pnpm exec prettier --check "apps/portfolio/src/**/*.{astro,ts,css}" "apps/portfolio/tests/**/*.mjs"`
Expected: all unit tests pass, every smoke check prints ✓, and prettier reports no issues.

- [ ] **Step 4: Manual pass with Shaun**

Run `pnpm --filter @heyshaun/portfolio preview` and record Lighthouse mobile Performance, LCP and CLS for `/en/` next to the current production numbers for heyshaun.fr. Then ask Shaun to proofread the FR strings added in this branch (the keys listed in the spec's "New copy" table) and to try the site on his phone.

- [ ] **Step 5: Commit**

```bash
git add -A apps/portfolio packages README.md
git commit -m "chore: remove pre-redesign leftovers and document the test suites"
```
