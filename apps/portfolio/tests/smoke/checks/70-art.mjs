// Chapter III: Drift lanes never pause, open the lightbox by click or keyboard; the gallery page still works.
import { readdirSync } from "node:fs";

const ART_COUNT = readdirSync(new URL("../../../src/assets/art/", import.meta.url)).filter((f) =>
  /\.(png|jpe?g|webp)$/i.test(f),
).length;

const toDrift = async (page, scrollTo) =>
  scrollTo(
    page,
    await page.evaluate(() => document.getElementById("drift").getBoundingClientRect().top + scrollY - 150),
  );
const lightboxOpen = (page) => page.$eval("#art-lightbox", (l) => !l.hidden);

export default [
  {
    name: "drift: three endless lanes that keep moving under the pointer",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await toDrift(page, scrollTo);
      assert.equal(await page.$$eval("#drift .d-lane", (l) => l.length), 3);
      assert.ok(await page.$$eval("#drift .d-row", (rows) => rows.every((r) => r.scrollWidth >= 2 * innerWidth)));
      // Lanes extend past both edges; hover a front card that is actually on screen
      const onScreen = await page.evaluateHandle(() =>
        [...document.querySelectorAll("#drift .d-lane.front .d-card")].find((c) => {
          const r = c.getBoundingClientRect();
          return r.left > 100 && r.right < innerWidth - 100;
        }),
      );
      await onScreen.hover({ force: true });
      assert.equal(
        await page.$eval("#drift .d-lane.front .d-row", (r) => getComputedStyle(r).animationPlayState),
        "running",
      );
    },
  },
  {
    name: "drift: clicking a front card opens that artwork",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      await toDrift(page, scrollTo);
      const card = await page.$("#drift .d-lane.front .d-card");
      const label = await card.getAttribute("aria-label");
      await card.click();
      await page.waitForTimeout(400);
      assert.equal(await lightboxOpen(page), true);
      assert.ok(label.endsWith(await page.textContent("#lightbox-title")), label);
      await page.keyboard.press("Escape");
      assert.equal(await lightboxOpen(page), false);
    },
  },
  {
    name: "drift: keyboard reaches front cards only, Enter opens, Escape returns focus",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      let lane = null;
      for (let i = 0; i < 120 && lane !== "front"; i++) {
        await page.keyboard.press("Tab");
        lane = await page.evaluate(() => document.activeElement.closest?.(".d-lane")?.classList[1] ?? null);
        assert.ok(lane === null || lane === "front", `focus reached the ${lane} lane`);
      }
      assert.equal(lane, "front");
      const id = await page.evaluate(() => document.activeElement.dataset.id);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(400);
      assert.equal(await lightboxOpen(page), true);
      await page.keyboard.press("Escape");
      assert.equal(await page.evaluate(() => document.activeElement.dataset.id), id);
    },
  },
  {
    name: "gallery page: the full grid and its lightbox still work",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/shaun-ai-gallery/");
      assert.equal(await page.$$eval("#art-grid .art-item", (i) => i.length), ART_COUNT);
      await page.click("#art-grid .holo-card");
      await page.waitForTimeout(400);
      assert.equal(await lightboxOpen(page), true);
    },
  },
];
