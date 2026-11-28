// Chapter II: pinned sideways dolly through the years, HUD, resize recalculation, reduced-motion fallback.
const geometry = (page) =>
  page.evaluate(() => {
    const hz = document.getElementById("timeline-hz");
    const tr = document.getElementById("timeline-track");
    return {
      h: hz.offsetHeight,
      expect: tr.scrollWidth - innerWidth + innerHeight,
      top: hz.getBoundingClientRect().top + scrollY,
      travel: tr.scrollWidth - innerWidth,
    };
  });

export default [
  {
    name: "timeline: section height is the travel plus one viewport",
    run: async ({ open, assert }) => {
      const g = await geometry((await open("/en/")).page);
      assert.ok(Math.abs(g.h - g.expect) <= 2, JSON.stringify(g));
    },
  },
  {
    name: "timeline: scrolling moves the camera and the HUD through the years to Now",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      const g = await geometry(page);
      await scrollTo(page, g.top + g.travel / 2);
      assert.match(await page.$eval("#timeline-track", (t) => t.style.transform), /translate3d\(-\d/);
      assert.match(await page.textContent("#timeline-now"), /^\d{4}$/);
      await scrollTo(page, g.top + g.travel);
      assert.equal(await page.textContent("#timeline-now"), "Now");
    },
  },
  {
    name: "timeline: resizing mid-pin recomputes the travel",
    run: async ({ open, scrollTo, assertNoOverflow, assert }) => {
      const { page } = await open("/en/");
      const g = await geometry(page);
      await scrollTo(page, g.top + g.travel / 2);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      const g2 = await geometry(page);
      assert.ok(Math.abs(g2.h - g2.expect) <= 2, JSON.stringify(g2));
      await assertNoOverflow(page);
    },
  },
  {
    name: "timeline: reduced motion is a native horizontal scroller",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      const r = await page.$eval("#timeline-pin", (p) => ({
        pos: getComputedStyle(p).position,
        scrolls: p.scrollWidth > p.clientWidth,
      }));
      assert.deepEqual(r, { pos: "relative", scrolls: true });
    },
  },
];
