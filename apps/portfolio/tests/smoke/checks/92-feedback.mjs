// Shaun's feedback on the running site: hero overlap on shorter windows, the dark band after the hero,
// chapter titles that wrap while flying in, the languages stat, and the redesigned secondary pages.
const layoutTop = (page, id) =>
  page.evaluate((elId) => {
    let y = 0;
    for (let el = document.getElementById(elId); el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }, id);

export default [
  {
    name: "feedback: on a 1512×757 laptop window the name, portrait and billing don't overlap",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { width: 1512, height: 757 });
      const r = await page.evaluate(() => {
        const box = (sel) => document.querySelector(sel).getBoundingClientRect();
        return {
          nameTop: box("#hero-w1 span").top,
          nameBottom: box("#hero-w2 span").bottom,
          taglineTop: box("#hero-billing .tagline").top,
        };
      });
      assert.ok(
        r.nameBottom <= r.taglineTop - 8,
        `FISCHMANN ends at ${r.nameBottom}, tagline starts at ${r.taglineTop}`,
      );
      assert.ok(r.nameTop >= 70, `SHAUN starts at ${r.nameTop}, under the nav`);
    },
  },
  {
    name: "feedback: the end of the hero fades its content, not a dark panel over the starfield",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await scrollTo(
        page,
        await page.evaluate(
          () => document.getElementById("hero").offsetHeight - document.getElementById("hero-pin").offsetHeight,
        ),
      );
      const r = await page.evaluate(() => ({
        overlay: Boolean(document.getElementById("hero-fade")),
        scene: +getComputedStyle(document.querySelector("#hero-pin .scene")).opacity,
      }));
      assert.equal(r.overlay, false, "an opaque #hero-fade panel still covers the pinned frame");
      assert.ok(r.scene < 0.2, `scene opacity ${r.scene}`);
    },
  },
  {
    name: "feedback: chapter titles keep the same line count while they fly in",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      for (const id of ["about-heading", "journey-heading", "timeline-heading", "art-heading"]) {
        if (!(await page.$(`#${id}`))) continue;
        const top = await layoutTop(page, id);
        await scrollTo(page, top - 900 + 20);
        const entering = await page.$eval(`#${id}`, (h) => h.offsetHeight);
        await scrollTo(page, top - 900 * 0.3);
        const atRest = await page.$eval(`#${id}`, (h) => h.offsetHeight);
        assert.equal(entering, atRest, `#${id}: ${entering}px while entering, ${atRest}px at rest`);
      }
    },
  },
  {
    name: "feedback: the stats row no longer shows languages spoken",
    run: async ({ open, assert }) => {
      for (const path of ["/en/", "/fr/"]) {
        const { page } = await open(path);
        const labels = await page.$$eval("#about .stat-label", (ls) => ls.map((l) => l.textContent.trim()));
        assert.equal(labels.length, 4, `${path}: ${labels.join(" | ")}`);
        assert.ok(!labels.some((l) => /language|langue/i.test(l)), labels.join(" | "));
      }
    },
  },
  {
    name: "feedback: credits, legal notice and 404 use the cinematic design",
    run: async ({ open, assert }) => {
      for (const [path, cards] of [
        ["/en/credits/", 3],
        ["/fr/credits/", 3],
        ["/en/legal-notice/", 4],
        ["/fr/legal-notice/", 4],
        ["/404.html", 0],
      ]) {
        const { page } = await open(path);
        const r = await page.evaluate(() => ({
          titleFont: getComputedStyle(document.querySelector("h1")).fontFamily,
          oldStyles: document.querySelectorAll("#main-content .glass-card, #main-content .gradient-text").length,
          cards: document.querySelectorAll("#main-content .doc-card").length,
        }));
        assert.match(r.titleFont, /Notable/, `${path} title font: ${r.titleFont}`);
        assert.equal(r.oldStyles, 0, `${path} still uses the old glass/gradient styles`);
        assert.equal(r.cards, cards, `${path} cards`);
      }
    },
  },
  {
    name: "feedback: page titles fit their column and the 404 code clears its heading",
    run: async ({ open, assert }) => {
      for (const path of ["/en/credits/", "/fr/credits/", "/en/legal-notice/", "/fr/legal-notice/"]) {
        for (const vp of [
          { width: 1512, height: 757 },
          { width: 360, height: 780 },
        ]) {
          const { page } = await open(path, { ...vp, reducedMotion: "reduce" });
          const r = await page.$eval("h1", (h) => ({ sw: h.scrollWidth, cw: h.clientWidth }));
          assert.ok(r.sw <= r.cw + 1, `${path} at ${vp.width}px: title ${r.sw}px in a ${r.cw}px column`);
        }
      }
      for (const width of [1512, 360]) {
        const { page } = await open("/404.html", { width, height: 757, reducedMotion: "reduce" });
        // Ink, not the font's content area: Notable declares a deep descent the digits never use.
        const r = await page.evaluate(() => {
          const code = document.querySelector(".nf-code");
          const cs = getComputedStyle(code);
          const ctx = document.createElement("canvas").getContext("2d");
          ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
          const m = ctx.measureText(code.textContent.trim());
          const range = document.createRange();
          range.selectNodeContents(code);
          const text = range.getBoundingClientRect();
          const inkBottom = text.top + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent;
          return {
            gap: document.getElementById("404-heading").getBoundingClientRect().top - inkBottom,
            offCentre: text.left + text.width / 2 - document.documentElement.clientWidth / 2,
          };
        });
        assert.ok(r.gap >= 16, `at ${width}px the 404 glyphs end ${r.gap}px above the heading`);
        assert.ok(Math.abs(r.offCentre) <= 2, `at ${width}px "404" sits ${r.offCentre}px off centre`);
      }
    },
  },
];
