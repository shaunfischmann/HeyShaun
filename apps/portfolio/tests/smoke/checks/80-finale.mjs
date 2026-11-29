// Finale: "Say hello!" fits its column, end credits on every page, the planet has risen at the bottom.
export default [
  {
    name: "finale: Say hello! fits its column in EN and FR, desktop and phone",
    run: async ({ open, scrollTo, assert }) => {
      for (const path of ["/en/", "/fr/"]) {
        for (const vp of [
          { width: 1440, height: 900 },
          { width: 390, height: 844 },
        ]) {
          const { page } = await open(path, vp);
          await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
          const [w, col] = await page.evaluate(() => {
            const say = document.getElementById("say");
            const p = getComputedStyle(say.parentElement);
            return [
              Math.max(say.offsetWidth, ...[...say.children].map((s) => s.offsetWidth)),
              say.parentElement.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight),
            ];
          });
          assert.ok(w <= col + 1 && w >= col * 0.85, `${path} ${vp.width}: ${w} in ${col}`);
        }
      }
    },
  },
  {
    name: "finale: end credits and legal links on every page",
    run: async ({ open, assert }) => {
      for (const path of ["/en/", "/en/credits/", "/en/legal-notice/", "/404.html", "/en/shaun-ai-gallery/"]) {
        const { page } = await open(path);
        assert.equal(await page.$$eval("#contact .credits .roll > div", (d) => d.length), 4, path);
        assert.ok(await page.$('#contact a[href$="/legal-notice/"]'), path);
      }
    },
  },
  {
    name: "finale: the planet has fully risen at the bottom of the page",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
      const py = await page.$eval("#planet", (p) => p.style.getPropertyValue("--py") || "0");
      assert.ok(Math.abs(parseFloat(py)) <= 1, py);
    },
  },
];
