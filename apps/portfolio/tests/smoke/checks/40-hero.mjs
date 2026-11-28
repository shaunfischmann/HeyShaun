// Opening titles: fitted name, camera push-in while pinned, theme switch, reduced motion.
export default [
  {
    name: "hero: both name lines fitted to the same width after fonts load",
    run: async ({ open, assert }) => {
      // Full width wherever the window is tall enough; shorter windows narrow the name (height budget)
      for (const [vp, fullWidth] of [
        [{ width: 1920, height: 1080 }, true],
        [{ width: 390, height: 844 }, true],
        [{ width: 1440, height: 900 }, false],
      ]) {
        const { page } = await open("/en/", vp);
        const [a, b, target] = await page.evaluate(() => {
          const g = Math.max(16, Math.min(40, innerWidth * 0.04));
          return [
            document.querySelector("#hero-w1 span").offsetWidth,
            document.querySelector("#hero-w2 span").offsetWidth,
            Math.min(1160, innerWidth - 2 * g),
          ];
        });
        const where = `${vp.width}×${vp.height}: ${a}, ${b} vs ${target}`;
        assert.ok(Math.abs(a - b) <= 2, where);
        assert.ok(fullWidth ? Math.abs(a - target) <= 2 : a <= target + 2, where);
      }
    },
  },
  {
    name: "hero: the frame stays pinned while the camera pushes in and FISCHMANN fades",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      const pinned = await page.evaluate(() => document.getElementById("hero").offsetHeight - innerHeight);
      await scrollTo(page, pinned / 2);
      assert.equal(await page.$eval("#hero-pin", (p) => Math.round(p.getBoundingClientRect().top)), 0);
      await scrollTo(page, pinned);
      await page.waitForTimeout(300);
      assert.ok(+(await page.$eval("#hero-ly-front", (e) => getComputedStyle(e).opacity)) < 0.05);
      assert.match(await page.$eval("#hero-rig", (e) => e.style.transform), /translateZ\(270/);
    },
  },
  {
    name: "hero: theme toggle shows the other portrait and drops the letterbox in light",
    run: async ({ open, assert }) => {
      const { page, errors } = await open("/en/", { theme: "dark" });
      assert.ok((await page.$eval(".hero-lb", (e) => e.offsetHeight)) > 0);
      await page.click("#theme-toggle");
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
      await page.waitForFunction(() => {
        const i = document.querySelector("#hero-port .portrait-img--light");
        return i.offsetWidth > 0 && i.complete && i.naturalWidth > 0;
      });
      assert.equal(await page.$eval(".hero-lb", (e) => e.offsetHeight), 0);
      assert.deepEqual(errors, []);
    },
  },
  {
    name: "hero: reduced motion is a static full-height opening",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { reducedMotion: "reduce" });
      const [h, vh, t] = await page.evaluate(() => [
        document.getElementById("hero").offsetHeight,
        innerHeight,
        document.getElementById("hero-rig").style.transform,
      ]);
      assert.ok(Math.abs(h - vh) <= 1, `${h} vs ${vh}`);
      assert.ok(t === "" || t === "none", t);
    },
  },
];
