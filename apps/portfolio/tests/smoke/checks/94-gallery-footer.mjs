// Round 3: the Shaun.AI gallery page in the cinematic design, the footer's legal row, the French location
// credit.
import { readdirSync } from "node:fs";

const ART_COUNT = readdirSync(new URL("../../../src/assets/art/", import.meta.url)).filter((f) =>
  /\.(png|jpe?g|webp)$/i.test(f),
).length;

const watchShifts = () => {
  window.__cls = 0;
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
};

export default [
  {
    name: "gallery: cinematic title card (Chapter III, Notable title with an outlined .AI, intro with Instagram)",
    run: async ({ open, assert }) => {
      for (const lang of ["en", "fr"]) {
        const { page } = await open(`/${lang}/shaun-ai-gallery/`);
        const r = await page.evaluate(() => {
          const h1 = document.querySelector("h1");
          return {
            h1s: document.querySelectorAll("h1").length,
            text: h1.textContent.replace(/\s+/g, ""),
            font: getComputedStyle(h1).fontFamily,
            outline: Boolean(h1.querySelector(".o")),
            kicker: document.querySelector(".page-header .kicker")?.textContent.trim(),
            back: document.querySelector(".page-header .back")?.getAttribute("href"),
            insta: Boolean(document.querySelector('.page-header .sub a[href*="instagram.com/shaun.ai"]')),
            old: document.querySelectorAll(
              "#main-content .glass-card, #main-content .gradient-text, #main-content .section-tag, #main-content [data-reveal], #main-content .holo-card",
            ).length,
          };
        });
        assert.equal(r.h1s, 1, `${lang}: ${r.h1s} h1`);
        assert.equal(r.text, "Shaun.AI");
        assert.match(r.font, /Notable/, `${lang} title font: ${r.font}`);
        assert.ok(r.outline, `${lang}: ".AI" isn't outlined`);
        assert.equal(r.kicker, lang === "fr" ? "Chapitre III" : "Chapter III");
        assert.equal(r.back, `/${lang}/`);
        assert.ok(r.insta, `${lang}: the intro lost its Instagram link`);
        assert.equal(r.old, 0, `${lang}: old glass/gradient/holo styles still on the page`);
      }
    },
  },
  {
    name: "gallery: every artwork is on the wall with alt text and a sharp srcset, and opens the lightbox",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/shaun-ai-gallery/");
      const stills = await page.evaluate(() =>
        [...document.querySelectorAll("#art-grid .still")].map((li) => {
          const img = li.querySelector("img");
          return {
            alt: img?.alt || "",
            candidates: (img?.getAttribute("srcset") || "").split(",").filter((c) => c.trim()).length,
            sizes: img?.getAttribute("sizes") || "",
            button: Boolean(li.querySelector("button.still-card[aria-label]")),
          };
        }),
      );
      assert.equal(stills.length, ART_COUNT, `${stills.length} of ${ART_COUNT} artworks on the wall`);
      for (const s of stills) {
        assert.ok(s.alt.trim().length > 3, `alt text "${s.alt}"`);
        assert.ok(s.candidates >= 2 && s.sizes, `"${s.alt}": ${s.candidates} srcset candidates, sizes "${s.sizes}"`);
        assert.ok(s.button, `"${s.alt}" has no lightbox button`);
      }
      await page.click("#art-grid .still-card");
      await page.waitForTimeout(400);
      assert.equal(await page.$eval("#art-lightbox", (l) => !l.hidden), true, "the lightbox didn't open");
    },
  },
  {
    name: "gallery: the wall is shuffled per visit before it paints (no layout shift) and its first row loads eagerly",
    run: async ({ open, assert }) => {
      const first = await open("/en/shaun-ai-gallery/", { init: watchShifts });
      await first.page.waitForTimeout(800);
      const a = await first.page.evaluate(() => ({
        cls: window.__cls,
        order: [...document.querySelectorAll("#art-grid .still")].slice(0, 6).map((li) => li.dataset.artId),
        eager: [...document.querySelectorAll("#art-grid .still img")].slice(0, 3).map((i) => i.loading),
      }));
      assert.ok(a.cls < 0.02, `CLS ${a.cls.toFixed(3)} on the gallery page`);
      assert.deepEqual(a.eager, ["eager", "eager", "eager"], "the first row is lazy-loaded");
      const second = await open("/en/shaun-ai-gallery/");
      const order = await second.page.evaluate(() =>
        [...document.querySelectorAll("#art-grid .still")].slice(0, 6).map((li) => li.dataset.artId),
      );
      assert.notDeepEqual(order, a.order, "the wall came out in the same order twice");
    },
  },
  {
    name: "gallery: phones get one column, no sideways scroll, and the title fits",
    run: async ({ open, assertNoOverflow, assert }) => {
      const { page } = await open("/fr/shaun-ai-gallery/", { width: 360, height: 780 });
      await assertNoOverflow(page);
      const r = await page.evaluate(() => {
        const h1 = document.querySelector("h1");
        return {
          sw: h1.scrollWidth,
          cw: h1.clientWidth,
          columns: getComputedStyle(document.getElementById("art-grid")).gridTemplateColumns.split(" ").length,
        };
      });
      assert.ok(r.sw <= r.cw + 1, `title ${r.sw}px in a ${r.cw}px column`);
      assert.equal(r.columns, 1, `${r.columns} columns on a 360px phone`);
    },
  },
  {
    name: "footer: the legal row lines up on every line",
    run: async ({ open, scrollTo, assert }) => {
      for (const [path, vp] of [
        ["/fr/", { width: 1512, height: 757 }],
        ["/en/", { width: 1512, height: 757 }],
        ["/fr/", { width: 390, height: 844 }],
      ]) {
        const { page } = await open(path, { ...vp, reducedMotion: "reduce" });
        await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
        const centres = await page.evaluate(() =>
          [...document.querySelectorAll(".legal > *")].map((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const r = range.getBoundingClientRect();
            return { text: el.textContent.trim(), y: r.top + r.height / 2 };
          }),
        );
        // Items whose centres are within 12px share a line; on a line they must line up to the pixel
        for (const a of centres) {
          for (const b of centres) {
            const d = Math.abs(a.y - b.y);
            if (d < 12)
              assert.ok(d <= 1, `${path} ${vp.width}px: "${a.text}" and "${b.text}" are ${d.toFixed(1)}px apart`);
          }
        }
      }
    },
  },
  {
    name: "footer: the French location credit reads naturally",
    run: async ({ open, assert }) => {
      for (const [lang, label] of [
        ["fr", "Lieu de tournage"],
        ["en", "Filmed on location"],
      ]) {
        const { page } = await open(`/${lang}/`);
        const labels = await page.$$eval(".roll dt", (dts) => dts.map((d) => d.textContent.trim()));
        assert.ok(labels.includes(label), `${lang} credits: ${labels.join(" | ")}`);
      }
    },
  },
];
