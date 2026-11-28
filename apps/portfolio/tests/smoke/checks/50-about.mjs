// Chapter I: the skill globe shows every skill, hover/focus updates the info line, filters dim the rest.
import { readFileSync } from "node:fs";

const SKILLS = JSON.parse(readFileSync(new URL("../../../src/data/SkillsData.json", import.meta.url)));

export default [
  {
    name: "about: the globe shows every skill and hover updates the info line",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await scrollTo(
        page,
        await page.evaluate(() => document.getElementById("globe").getBoundingClientRect().top + scrollY - 200),
      );
      assert.equal(await page.$$eval("#globe .gn", (n) => n.length), SKILLS.length);
      // Entering the globe eases its spin to a stop, like a real pointer would; then pick the front star
      const box = await page.$eval("#globe", (g) => {
        const r = g.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(box.x, box.y);
      await page.waitForTimeout(800);
      const front = await page.evaluateHandle(
        () => [...document.querySelectorAll("#globe .gn")].sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0],
      );
      await front.hover({ force: true }); // the globe still drifts a little while easing out
      assert.ok((await page.textContent("#globe-info")).includes(await front.evaluate((n) => n.dataset.name)));
    },
  },
  {
    name: "about: on a phone the stars stay small relative to the globe",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { width: 390, height: 844, reducedMotion: "reduce" });
      const [largest, globe] = await page.evaluate(() => [
        Math.max(...[...document.querySelectorAll("#globe .gn")].map((n) => n.getBoundingClientRect().width)),
        document.getElementById("globe").clientWidth,
      ]);
      assert.ok(largest <= globe * 0.17, `largest star ${largest.toFixed(0)}px on a ${globe}px globe`);
    },
  },
  {
    name: "about: a filter dims the other categories and a focused node updates the info line",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      await page.click('[data-filter="tech"]');
      await page.waitForTimeout(100);
      const ops = await page.$$eval("#globe .gn", (ns) =>
        ns.map((n) => ({ cat: n.dataset.cat, o: +getComputedStyle(n).opacity })),
      );
      assert.ok(ops.filter((n) => n.cat !== "tech").every((n) => n.o < 0.2));
      assert.ok(ops.filter((n) => n.cat === "tech").every((n) => n.o >= 0.4));
      await page.focus('#globe .gn[data-name="PHP"]');
      assert.match(await page.textContent("#globe-info"), /PHP/);
    },
  },
];
