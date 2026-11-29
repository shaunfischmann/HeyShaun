// Round 4: the Shaun.AI intro is back on the homepage, globe icons stay under the menu, 600+ partners.
export default [
  {
    name: "round 4: Chapter III introduces Shaun.AI again (without repeating the Instagram button)",
    run: async ({ open, assert }) => {
      for (const [lang, words] of [
        ["en", /surrealist aesthetics/],
        ["fr", /esthétiques surréalistes/],
      ]) {
        const { page } = await open(`/${lang}/`, { reducedMotion: "reduce" });
        const r = await page.evaluate(() => {
          const p = document.querySelector("#art .chapter .ch-sub");
          return (
            p && {
              text: p.textContent.trim(),
              links: p.querySelectorAll("a").length,
              width: p.getBoundingClientRect().width,
            }
          );
        });
        assert.ok(r, `${lang}: no intro under the Chapter III title`);
        assert.match(r.text, words, `${lang} intro: "${r.text}"`);
        assert.equal(r.links, 0, `${lang}: the intro repeats the Instagram link the buttons already give`);
        assert.ok(r.width > 200, `${lang}: the intro isn't visible`);
      }
    },
  },
  {
    name: "round 4: globe icons pass under the menu, never over it (desktop and phone)",
    run: async ({ open, scrollTo, assert }) => {
      for (const vp of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        const { page } = await open("/en/", { ...vp, reducedMotion: "reduce" });
        const navBox = await page.evaluate(() => {
          const r = document.querySelector("header nav, nav").getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });
        // Slide the globe up under the menu, a few positions, and probe every icon that overlaps it
        const globeTop = await page.evaluate(
          () => document.getElementById("globe").getBoundingClientRect().top + scrollY,
        );
        let probed = 0;
        for (const offset of [0, 60, 140, 240, 360]) {
          await scrollTo(page, globeTop + offset - navBox.top);
          const hits = await page.evaluate((nav) => {
            const out = [];
            for (const node of document.querySelectorAll("#globe .gn")) {
              const r = node.getBoundingClientRect();
              const x = Math.max(r.left, nav.left) + 2;
              const y = Math.max(r.top, nav.top) + 2;
              if (x >= Math.min(r.right, nav.right) || y >= Math.min(r.bottom, nav.bottom)) continue;
              const top = document.elementFromPoint(x, y);
              out.push({ skill: node.dataset.name, onTop: Boolean(top?.closest(".gn")) });
            }
            return out;
          }, navBox);
          probed += hits.length;
          const over = hits.filter((h) => h.onTop).map((h) => h.skill);
          assert.deepEqual(over, [], `${vp.width}px: ${over.join(", ")} drawn over the menu`);
        }
        assert.ok(probed > 0, `${vp.width}px: no icon ever slid under the menu, the check proved nothing`);
      }
    },
  },
  {
    name: "round 4: 600+ partners everywhere the figure appears",
    run: async ({ open, assert }) => {
      for (const lang of ["en", "fr"]) {
        const { page } = await open(`/${lang}/`, { reducedMotion: "reduce" });
        const r = await page.evaluate(() => ({
          stats: [...document.querySelectorAll("#about .stat-n")].map((s) => s.textContent.trim()),
          stale: (document.body.innerText + [...document.querySelectorAll("img")].map((i) => i.alt).join(" ")).includes(
            "500+",
          ),
        }));
        assert.ok(r.stats.includes("600+"), `${lang} stats: ${r.stats.join(", ")}`);
        assert.equal(r.stale, false, `${lang}: "500+" still on the page`);
      }
    },
  },
];
