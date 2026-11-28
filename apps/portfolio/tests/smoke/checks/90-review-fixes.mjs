// Regression checks for the final whole-branch review: deep links, keyboard focus inside the pinned
// timeline and Drift, landscape phones, idle animation loops, and French titles at 360px.

// Count requestAnimationFrame callbacks over `ms` (wraps the global, which every loop calls each frame).
const rafPerSecond = (page, ms = 1000) =>
  page.evaluate(
    (wait) =>
      new Promise((resolve) => {
        let count = 0;
        const original = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => original((t) => (count++, cb(t)));
        setTimeout(() => resolve((count * 1000) / wait), wait);
      }),
    ms,
  );

const layoutTop = (page, id) =>
  page.evaluate((elId) => {
    let y = 0;
    for (let el = document.getElementById(elId); el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }, id);

export default [
  {
    name: "review: deep links to #art and #contact land on their chapter",
    run: async ({ open, assert }) => {
      for (const id of ["art", "contact"]) {
        const { page } = await open(`/en/#${id}`);
        await page.waitForTimeout(500);
        const top = await page.$eval(`#${id}`, (el) => el.getBoundingClientRect().top);
        assert.ok(top > -5 && top < 200, `#${id} sits ${Math.round(top)}px from the top`);
      }
    },
  },
  {
    name: "review: keyboard focus on a timeline link keeps the chapter intact and centres the card",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await scrollTo(page, (await layoutTop(page, "timeline-hz")) - 200);
      await page.$$eval("#timeline-track .ev-link", (links) => links[3].focus());
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const link = document.activeElement;
        const card = link.closest(".card");
        const rect = card.getBoundingClientRect();
        return {
          scrollLeft: document.getElementById("timeline-pin").scrollLeft,
          opacity: +getComputedStyle(card).opacity,
          onScreen: rect.left >= 0 && rect.right <= innerWidth,
        };
      });
      assert.deepEqual(r, { scrollLeft: 0, opacity: 1, onScreen: true });
    },
  },
  {
    name: "review: keyboard focus in Drift keeps the lanes in place, pauses the row and shows the card",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      await scrollTo(page, (await layoutTop(page, "drift")) - 150);
      await page.focus('#art .ai-links a[href*="shaun-ai-gallery"]');
      await page.keyboard.press("Tab");
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const card = document.activeElement;
        const rect = card.getBoundingClientRect();
        return {
          isFrontCard: card.matches(".d-lane.front .d-card"),
          scrollLeft: document.getElementById("drift").scrollLeft,
          paused: getComputedStyle(card.closest(".d-row")).animationPlayState === "paused",
          onScreen: rect.left >= 0 && rect.right <= innerWidth,
        };
      });
      assert.deepEqual(r, { isFrontCard: true, scrollLeft: 0, paused: true, onScreen: true });
    },
  },
  {
    name: "review: on a landscape phone the hero push-in completes before the frame releases",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/", { width: 844, height: 390 });
      await scrollTo(
        page,
        await page.evaluate(
          () => document.getElementById("hero").offsetHeight - document.getElementById("hero-pin").offsetHeight,
        ),
      );
      const front = +(await page.$eval("#hero-ly-front", (e) => getComputedStyle(e).opacity));
      assert.ok(front < 0.05, `FISCHMANN still at ${front}`);
    },
  },
  {
    name: "review: on a landscape phone the timeline finishes while pinned with the HUD on screen",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/", { width: 844, height: 390 });
      const g = await page.evaluate(() => {
        const hz = document.getElementById("timeline-hz");
        const tr = document.getElementById("timeline-track");
        const pin = document.getElementById("timeline-pin");
        return { h: hz.offsetHeight, pinH: pin.offsetHeight, travel: tr.scrollWidth - innerWidth };
      });
      assert.ok(Math.abs(g.h - (g.travel + g.pinH)) <= 2, JSON.stringify(g));
      await scrollTo(page, (await layoutTop(page, "timeline-hz")) + g.travel);
      const hud = await page.$eval("#timeline-now", (n) => ({
        text: n.textContent,
        bottom: n.getBoundingClientRect().bottom,
      }));
      assert.equal(hud.text, "Now");
      assert.ok(hud.bottom <= 390, `HUD bottom at ${hud.bottom}px`);
    },
  },
  {
    name: "review: no animation loop keeps running on an idle light-theme page",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/credits/", { theme: "light" });
      await page.waitForTimeout(300);
      const rate = await rafPerSecond(page);
      assert.ok(rate <= 3, `${rate} rAF callbacks per second`);
    },
  },
  {
    name: "review: the globe stops animating once nothing moves (reduced motion, or hovered)",
    run: async ({ open, scrollTo, assert }) => {
      const reduced = await open("/en/", { reducedMotion: "reduce", theme: "light" });
      await scrollTo(reduced.page, (await layoutTop(reduced.page, "globe")) - 200);
      await reduced.page.waitForTimeout(300);
      let rate = await rafPerSecond(reduced.page);
      assert.ok(rate <= 3, `reduced motion: ${rate} rAF/s`);

      const { page } = await open("/en/", { theme: "light" });
      await scrollTo(page, (await layoutTop(page, "globe")) - 200);
      const c = await page.$eval("#globe", (g) => {
        const r = g.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(c.x, c.y);
      await page.waitForTimeout(4000);
      rate = await rafPerSecond(page);
      assert.ok(rate <= 3, `hovered: ${rate} rAF/s`);
    },
  },
  {
    name: "review: chapter titles fit a 360px phone in French",
    run: async ({ open, assert }) => {
      const { page } = await open("/fr/", { width: 360, height: 780, reducedMotion: "reduce" });
      const titles = await page.$$eval(".ch-title", (hs) =>
        hs.map((h) => ({ text: h.textContent.trim(), sw: h.scrollWidth, cw: h.clientWidth })),
      );
      for (const t of titles) assert.ok(t.sw <= t.cw + 1, `"${t.text}" is ${t.sw}px in a ${t.cw}px column`);
    },
  },
];
