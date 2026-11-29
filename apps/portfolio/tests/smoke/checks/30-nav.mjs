// Floating top bar: turns to glass after 40px, highlights the chapter in view, phone menu works.
export default [
  {
    name: "nav: glass after 40px and the active link follows the section",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      assert.equal(await page.$eval("#site-nav", (n) => n.classList.contains("is-scrolled")), false);
      await scrollTo(page, 200);
      assert.equal(await page.$eval("#site-nav", (n) => n.classList.contains("is-scrolled")), true);
      const top = await page.evaluate(() => document.getElementById("timeline").getBoundingClientRect().top + scrollY);
      await scrollTo(page, top + 200);
      await page.waitForTimeout(150);
      assert.equal(await page.$eval("a.nav-link.is-active", (a) => a.dataset.section), "timeline");
      assert.deepEqual(await page.$$eval("a.nav-link i", (is) => is.map((i) => i.textContent)), ["I", "II", "III"]);
    },
  },
  {
    name: "nav: phone menu opens and closes after picking a link",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { width: 390, height: 844 });
      await page.click("#nav-toggle");
      assert.equal(await page.$eval("#mobile-menu", (m) => m.hidden), false);
      await page.click('#mobile-menu a[data-section="about"]');
      await page.waitForTimeout(150);
      assert.equal(await page.$eval("#mobile-menu", (m) => m.hidden), true);
    },
  },
];
