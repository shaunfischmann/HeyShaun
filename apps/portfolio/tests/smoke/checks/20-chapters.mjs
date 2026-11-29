// Chapter titles fly in from depth and are fully at rest once in view.
const pose = (page) =>
  page.evaluate(() => {
    const s = getComputedStyle(document.getElementById("about-heading"));
    return { o: +s.opacity, f: s.filter };
  });

export default [
  {
    name: "chapters: title waits blurred below the fold and is at rest once in view",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      // Layout position (offsetTop chain) — getBoundingClientRect would include the fly-in transform
      const top = await page.evaluate(() => {
        let y = 0;
        for (let el = document.getElementById("about-heading"); el; el = el.offsetParent) y += el.offsetTop;
        return y;
      });
      await scrollTo(page, top - 900 + 10);
      const below = await pose(page);
      assert.ok(below.o < 0.2 && below.f.includes("blur"), JSON.stringify(below));
      await scrollTo(page, top - 900 * 0.3);
      assert.deepEqual(await pose(page), { o: 1, f: "none" });
    },
  },
  {
    name: "chapters: reduced motion leaves titles at rest",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      assert.deepEqual(await pose(page), { o: 1, f: "none" });
    },
  },
];
