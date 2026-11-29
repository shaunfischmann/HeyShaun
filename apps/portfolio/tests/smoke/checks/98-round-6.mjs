// Round 6: the years figure follows the calendar (built from the October 2013 start), and 36 countries
// joins the stats row as a fourth figure that fits at every width.
const START = { y: 2013, m: 9 }; // October 2013
const now = new Date();
const YEARS = now.getUTCFullYear() - START.y - (now.getUTCMonth() < START.m ? 1 : 0);

export default [
  {
    name: "round 6: the years figure is computed everywhere it appears",
    run: async ({ open, assert }) => {
      for (const lang of ["en", "fr"]) {
        const { page } = await open(`/${lang}/`, { reducedMotion: "reduce" });
        const r = await page.evaluate(() => {
          const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
            .map((s) => s.textContent)
            .join(" ");
          const skills = [...document.querySelectorAll("#globe .gn")].map((b) => b.textContent).join(" ");
          return {
            stat: document.querySelector("#about .stat-n").textContent.trim(),
            text: [document.querySelector('meta[name="description"]').content, ld, skills].join(" "),
          };
        });
        assert.equal(r.stat, `${YEARS}+`, `${lang} years stat`);
        assert.ok(
          r.text.includes(`${YEARS}+`) || r.text.includes(`${YEARS} ans`),
          `${lang}: ${YEARS} years missing from meta/JSON-LD/skills`,
        );
        assert.ok(!/\{years\}/.test(r.text), `${lang}: an unfilled {years} placeholder`);
        if (YEARS !== 12) assert.ok(!/\b12\+|\b12 ans/.test(r.text), `${lang}: a stale 12+ is left`);
      }
      const { page } = await open("/en/");
      const llms = await page.evaluate(() => fetch("/llms.txt").then((res) => res.text()));
      assert.ok(llms.includes(`${YEARS}+ years`) && !llms.includes("{"), "llms.txt years");
    },
  },
  {
    name: "round 6: four stats (years, APIs, partners, 36 countries) that fit at every width, 2×2 on phones",
    run: async ({ open, assert }) => {
      for (const [width, columns] of [
        [1512, 4],
        [1024, 4],
        [901, 4],
        [900, 2],
        [390, 2],
        [360, 2],
      ]) {
        const { page } = await open("/fr/", { width, height: 900, reducedMotion: "reduce" });
        const r = await page.evaluate(() => {
          const stats = [...document.querySelectorAll("#about .stat")];
          return {
            columns: getComputedStyle(document.querySelector("#about .stats")).gridTemplateColumns.split(" ").length,
            items: stats.map((s) => ({
              n: s.querySelector(".stat-n").textContent.trim(),
              label: s.querySelector(".stat-label").textContent.trim(),
              fits: s.querySelector(".stat-n").getBoundingClientRect().width <= s.getBoundingClientRect().width + 1,
            })),
          };
        });
        assert.equal(r.items.length, 4, `${width}px: ${r.items.length} stats`);
        assert.deepEqual(
          r.items.slice(1).map((i) => i.n),
          ["80+", "600+", "36"],
          `${width}px figures`,
        );
        assert.match(r.items[3].label, /pays/i, `${width}px label: ${r.items[3].label}`);
        assert.equal(r.columns, columns, `${width}px: ${r.columns} columns`);
        const over = r.items.filter((i) => !i.fits).map((i) => i.n);
        assert.deepEqual(over, [], `${width}px: ${over.join(", ")} wider than its column`);
      }
    },
  },
  {
    name: "round 6: the menu bar really blurs what passes under it (Chrome keeps the unprefixed property)",
    run: async ({ open, scrollTo, assert }) => {
      for (const vp of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        const { page } = await open("/en/", { ...vp, reducedMotion: "reduce" });
        await scrollTo(page, 1200);
        await page.waitForTimeout(500);
        const blur = await page.$eval("#site-nav .bar", (b) => getComputedStyle(b).backdropFilter);
        assert.match(blur, /blur/, `${vp.width}px: menu bar backdrop-filter is "${blur}"`);
      }
    },
  },
];
