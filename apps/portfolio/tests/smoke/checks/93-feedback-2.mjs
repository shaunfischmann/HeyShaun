// Shaun's second round: no letterbox bars, a portrait that steps aside to show the name, room around the
// big titles, the Apimo logo on the title's line, and what Lighthouse flagged (contrast, tap targets,
// layout shift, LCP discovery).

// In-page helper: where a Notable title's letters really start and end. The font declares a deep
// descent its capitals never use, so the element's box is not its ink. Text-node rects are the font's
// content area, so content top + ascent is the baseline.
export function ink(el) {
  const cs = getComputedStyle(el);
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(el.textContent.trim());
  const rects = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    rects.push(...[...range.getClientRects()].filter((r) => r.width > 0));
  }
  const firstTop = Math.min(...rects.map((r) => r.top));
  const lastTop = Math.max(...rects.map((r) => r.top));
  return {
    top: firstTop + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent,
    bottom: lastTop + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent,
    size: parseFloat(cs.fontSize),
  };
}

// In-page helper: text whose colour fails WCAG AA against the first opaque background behind it.
function contrastFailures() {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) =>
    [r, g, b]
      .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length >= 3 && (c[3] ?? 1) > 0.9) return c;
    }
    return rgb(getComputedStyle(document.body).backgroundColor);
  };
  const out = [];
  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || !el.getClientRects().length) continue;
    if (el.closest("[aria-hidden=true], .sr-only")) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    let opacity = 1;
    for (let e = el; e; e = e.parentElement) opacity *= +getComputedStyle(e).opacity;
    const c = rgb(s.color);
    if (opacity < 0.1 || (c[3] ?? 1) === 0) continue;
    const bg = bgOf(el);
    const a = (c[3] ?? 1) * opacity;
    const fg = [0, 1, 2].map((i) => c[i] * a + bg[i] * (1 - a));
    const [L1, L2] = [lum(fg), lum(bg)];
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(s.fontSize);
    const large = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5))
      out.push(`"${el.textContent.trim().slice(0, 24)}" ${ratio.toFixed(2)}:1 (${s.color})`);
  }
  return [...new Set(out)];
}

const withInk = (page) => page.evaluate(`window.__ink = ${ink.toString()}`);

export default [
  {
    name: "round 2: no letterbox bars on the hero, in dark or light",
    run: async ({ open, assert }) => {
      for (const theme of ["dark", "light"]) {
        const { page } = await open("/en/", { theme });
        const r = await page.evaluate(() => ({
          bars: document.querySelectorAll(".hero-lb").length,
          gap:
            document.getElementById("hero-pin").getBoundingClientRect().bottom -
            document.getElementById("hero-billing").getBoundingClientRect().bottom,
        }));
        assert.equal(r.bars, 0, `${theme}: letterbox bars still in the hero`);
        assert.ok(Math.abs(r.gap - 26) <= 2, `${theme}: the billing sits ${r.gap}px above the frame's bottom`);
      }
    },
  },
  {
    name: "round 2: hovering the portrait fades it so the whole name shows, then it comes back",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const c = await page.evaluate(() => {
        const r = document.getElementById("hero-port").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
      });
      const opacity = () => page.$eval("#hero-port", (p) => +getComputedStyle(p).opacity);
      // The portrait's square box is mostly empty: its top corner is sky, not Shaun
      const corner = await page.evaluate(() => {
        const r = document.getElementById("hero-port").getBoundingClientRect();
        return { x: r.left + r.width * 0.06, y: r.top + r.height * 0.06 };
      });
      await page.mouse.move(corner.x, corner.y, { steps: 4 });
      await page.waitForTimeout(700);
      const atCorner = await opacity();
      assert.ok(atCorner > 0.95, `portrait opacity ${atCorner} with the pointer in its empty corner`);
      await page.mouse.move(c.x, c.y, { steps: 4 });
      await page.waitForTimeout(900);
      const hovered = await opacity();
      assert.ok(hovered < 0.3, `portrait opacity ${hovered} under the pointer`);
      await page.mouse.click(c.x, c.y);
      await page.mouse.move(8, c.y, { steps: 4 });
      await page.waitForTimeout(900);
      const left = await opacity();
      assert.ok(left > 0.95, `portrait opacity ${left} after a click and the pointer leaving`);
    },
  },
  {
    name: "round 2: on a phone, tapping the portrait hides it and tapping again brings it back",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { width: 390, height: 844, touch: true });
      const c = await page.evaluate(() => {
        const r = document.getElementById("hero-port").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
      });
      const opacity = () => page.$eval("#hero-port", (p) => +getComputedStyle(p).opacity);
      await page.touchscreen.tap(c.x, c.y);
      await page.waitForTimeout(900);
      const tapped = await opacity();
      assert.ok(tapped < 0.3, `portrait opacity ${tapped} after a tap`);
      await page.touchscreen.tap(c.x, c.y);
      await page.waitForTimeout(900);
      const again = await opacity();
      assert.ok(again > 0.95, `portrait opacity ${again} after a second tap`);
    },
  },
  {
    name: "round 2: the portrait doesn't fade by itself under a resting cursor (page load, scrolling)",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/");
      const c = await page.evaluate(() => {
        const r = document.getElementById("hero-port").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
      });
      const opacity = () => page.$eval("#hero-port", (p) => +getComputedStyle(p).opacity);
      await page.mouse.move(c.x, c.y);
      await page.reload({ waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(900);
      const loaded = await opacity();
      assert.ok(loaded > 0.95, `portrait opacity ${loaded} after loading under a resting cursor`);
      await scrollTo(page, 160);
      await page.waitForTimeout(900);
      const scrolled = await opacity();
      assert.ok(scrolled > 0.95, `portrait opacity ${scrolled} after scrolling under a resting cursor`);
    },
  },
  {
    name: "round 2: the opening still appears when the page's last script or the hero script fails",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", { block: ["**/BaseLayout.astro_astro_type_script*.js"] });
      const set = await page
        .waitForFunction(() => document.getElementById("hero-pin").classList.contains("is-set"), null, {
          timeout: 2000,
        })
        .then(
          () => true,
          () => false,
        );
      assert.ok(set, "the hero waited for the layout script at the end of the page");
      const failed = await open("/en/", { block: ["**/Hero.astro_astro_type_script*.js"] });
      await failed.page.waitForTimeout(3200);
      const visibility = await failed.page.$eval("#hero-pin .scene", (e) => getComputedStyle(e).visibility);
      assert.equal(visibility, "visible", "without its script the opening stays hidden");
    },
  },
  {
    name: "round 2: the name never shows wider than the frame, with Notable late or blocked",
    run: async ({ open, assert }) => {
      // Sample the visible name while the page loads with Notable 1.2s late
      const late = await open("/en/", {
        fontDelay: 1200,
        init: () => {
          window.__overflow = 0;
          const tick = () => {
            const pin = document.getElementById("hero-pin");
            const span = document.querySelector("#hero-w2 span");
            if (pin?.classList.contains("is-set") && span && getComputedStyle(span).visibility === "visible") {
              window.__overflow = Math.max(window.__overflow, span.getBoundingClientRect().right - pin.clientWidth);
            }
            if (performance.now() < 4000) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        },
      });
      await late.page.waitForTimeout(1500);
      const overflow = await late.page.evaluate(() => window.__overflow);
      assert.ok(overflow <= 2, `FISCHMANN ran ${Math.round(overflow)}px past the frame while Notable was late`);
      // Fonts blocked for good (privacy settings): the name is fitted to the fallback instead
      const blocked = await open("/en/", { block: ["**/*.woff2"] });
      await blocked.page.waitForTimeout(3500);
      const r = await blocked.page.evaluate(() => {
        const box = (sel) => document.querySelector(sel).getBoundingClientRect();
        return {
          visible: getComputedStyle(document.querySelector("#hero-w1 span")).visibility,
          w1: box("#hero-w1 span").width,
          w2: box("#hero-w2 span").width,
          right: Math.max(box("#hero-w1 span").right, box("#hero-w2 span").right),
          frame: document.getElementById("hero-pin").clientWidth,
        };
      });
      assert.equal(r.visible, "visible", "with web fonts blocked the name never shows");
      assert.ok(
        r.right <= r.frame + 1,
        `with web fonts blocked the name ends at ${Math.round(r.right)}px in a ${r.frame}px frame`,
      );
      assert.ok(
        Math.abs(r.w1 - r.w2) <= 3,
        `with web fonts blocked the lines are ${Math.round(r.w1)} and ${Math.round(r.w2)}px wide`,
      );
    },
  },
  {
    name: "round 2: chapter titles have room under their eyebrow and above the content",
    run: async ({ open, assert }) => {
      for (const vp of [
        { width: 1512, height: 757 },
        { width: 390, height: 844 },
      ]) {
        const { page } = await open("/en/", { ...vp, reducedMotion: "reduce" });
        await withInk(page);
        for (const id of ["about-heading", "timeline-heading", "art-heading"]) {
          const r = await page.evaluate((hid) => {
            const h = document.getElementById(hid);
            const header = h.closest(".chapter");
            return {
              ...window.__ink(h),
              kicker: header.querySelector(".ch-kicker").getBoundingClientRect().bottom,
              next: header.nextElementSibling.getBoundingClientRect().top,
            };
          }, id);
          const below = Math.round(r.next - r.bottom);
          const above = Math.round(r.top - r.kicker);
          assert.ok(below >= Math.max(48, 0.6 * r.size), `${vp.width}px #${id}: ${below}px under a ${r.size}px title`);
          assert.ok(above >= 0.35 * r.size, `${vp.width}px #${id}: ${above}px between eyebrow and title`);
        }
      }
    },
  },
  {
    name: "round 2: the contact title has room around it",
    run: async ({ open, assert }) => {
      for (const [path, vp] of [
        ["/fr/", { width: 1512, height: 757 }],
        ["/en/", { width: 1512, height: 757 }],
        ["/fr/", { width: 390, height: 844 }],
        ["/en/", { width: 390, height: 844 }],
      ]) {
        const { page } = await open(path, { ...vp, reducedMotion: "reduce" });
        await withInk(page);
        const r = await page.evaluate(() => {
          const range = document.createRange();
          range.selectNodeContents(document.querySelector(".c-hey"));
          // On phones "SAY / HELLO!" stacks and each line gets its own fitted size: measure the lines
          const lines = [...document.querySelectorAll("#say span")].map((s) => window.__ink(s));
          return {
            top: Math.min(...lines.map((l) => l.top)),
            bottom: Math.max(...lines.map((l) => l.bottom)),
            size: lines.at(-1).size,
            hey: range.getBoundingClientRect().bottom,
            sub: document.querySelector(".fin-sub").getBoundingClientRect().top,
          };
        });
        const below = Math.round(r.sub - r.bottom);
        const above = Math.round(r.top - r.hey);
        assert.ok(
          below >= Math.max(40, 0.3 * r.size),
          `${path} ${vp.width}px: ${below}px between the title and its text`,
        );
        assert.ok(above >= 24, `${path} ${vp.width}px: ${above}px between the script line and the title`);
      }
    },
  },
  {
    name: "round 2: credits and legal titles have room before their intro line",
    run: async ({ open, assert }) => {
      for (const path of ["/en/credits/", "/fr/legal-notice/"]) {
        for (const vp of [
          { width: 1512, height: 757 },
          { width: 360, height: 780 },
        ]) {
          const { page } = await open(path, { ...vp, reducedMotion: "reduce" });
          await withInk(page);
          const r = await page.evaluate(() => ({
            ...window.__ink(document.querySelector(".page-title")),
            sub: document.querySelector(".page-header .sub").getBoundingClientRect().top,
          }));
          const below = Math.round(r.sub - r.bottom);
          assert.ok(
            below >= Math.max(32, 0.45 * r.size),
            `${path} ${vp.width}px: ${below}px under a ${r.size}px title`,
          );
        }
      }
    },
  },
  {
    name: "round 2: the Apimo logo is centred on the title's capitals, and a little larger",
    run: async ({ open, assert }) => {
      for (const theme of ["light", "dark"]) {
        const { page } = await open("/en/", { width: 1512, height: 757, theme, reducedMotion: "reduce" });
        const r = await page.evaluate(() => {
          const h = document.querySelector(".bio-head");
          const img = [...h.querySelectorAll("img")].find((i) => getComputedStyle(i).display !== "none");
          const text = [...h.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
          const range = document.createRange();
          range.selectNodeContents(text);
          const tr = range.getClientRects()[0];
          const cs = getComputedStyle(h);
          const ctx = document.createElement("canvas").getContext("2d");
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const m = ctx.measureText("H");
          const capCentre = tr.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent / 2;
          const ir = img.getBoundingClientRect();
          // The wordmark's letters fill the top 40 of its 67 units; the rest is the "p" descender
          return { off: ir.top + ir.height * (20 / 67) - capCentre, height: ir.height };
        });
        assert.ok(r.height >= 34, `${theme}: logo ${r.height}px tall`);
        assert.ok(Math.abs(r.off) <= 2, `${theme}: logo letters sit ${r.off.toFixed(1)}px off the capitals' centre`);
      }
    },
  },
  {
    name: "round 2: text meets WCAG AA contrast in both themes",
    run: async ({ open, assert }) => {
      for (const theme of ["light", "dark"]) {
        for (const path of ["/en/", "/en/credits/", "/en/shaun-ai-gallery/", "/404.html"]) {
          const { page } = await open(path, { theme, reducedMotion: "reduce" });
          // Let entrance fades finish (looping animations never do)
          await page.waitForFunction(() =>
            document
              .getAnimations()
              .every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity),
          );
          const fails = await page.evaluate(`(${contrastFailures.toString()})()`);
          assert.equal(fails.length, 0, `${theme} ${path}: ${fails.slice(0, 4).join("; ")}`);
        }
      }
    },
  },
  {
    name: "round 2: footer links and the phone globe's skill buttons are at least 24px",
    run: async ({ open, scrollTo, assert }) => {
      const { page } = await open("/en/", { width: 390, height: 844, reducedMotion: "reduce" });
      await scrollTo(
        page,
        await page.evaluate(() => document.getElementById("globe").getBoundingClientRect().top + scrollY - 100),
      );
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({
        legal: Math.min(...[...document.querySelectorAll(".legal a")].map((a) => a.getBoundingClientRect().height)),
        globe: Math.min(
          ...[...document.querySelectorAll("#globe .gn")].map((b) => {
            const rect = b.getBoundingClientRect();
            return Math.min(rect.width, rect.height);
          }),
        ),
      }));
      assert.ok(r.legal >= 24, `footer link ${r.legal}px tall`);
      assert.ok(r.globe >= 23.5, `smallest skill button ${r.globe.toFixed(1)}px`);
    },
  },
  {
    name: "round 2: the portrait preload and the display font start from <head>, with no blocking stylesheet",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const html = await page.evaluate(() => fetch(location.href).then((res) => res.text()));
      const head = html.slice(0, html.indexOf("</head>"));
      assert.ok(head.includes("imageSrcset"), "the portrait preload is not in <head>");
      assert.equal(
        head.search(/<link[^>]+rel="stylesheet"/),
        -1,
        "a render-blocking stylesheet is still linked in <head>",
      );
      const r = await page.evaluate(() => {
        const notable = [];
        for (const sheet of document.styleSheets) {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSFontFaceRule && rule.style.getPropertyValue("font-family").includes("Notable")) {
              notable.push(...(rule.style.getPropertyValue("src").match(/\/_astro\/fonts\/[^)"']+\.woff2/g) || []));
            }
          }
        }
        return {
          fonts: [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => new URL(l.href).pathname),
          notable,
          image: document.querySelector('link[rel="preload"][as="image"]')?.imageSrcset || "",
        };
      });
      assert.ok(
        r.notable.length && r.fonts.some((f) => r.notable.includes(f)),
        `Notable not preloaded (${r.fonts.join(", ")})`,
      );
      assert.match(r.image, /dark-shaun/, "the preload doesn't follow the dark theme");
      // The preloaded file is the one the hero <img> uses: one download, not two
      await page.waitForFunction(() => {
        const img = document.querySelector("#hero-port .portrait-img--dark");
        return img.complete && img.naturalWidth > 0;
      });
      const fetched = await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((e) => e.name.includes("-shaun-transparent"))
          .map((e) => e.name),
      );
      assert.equal(fetched.length, 1, `portrait downloads: ${fetched.join(", ")}`);
    },
  },
  {
    name: "round 2: late fonts don't make the opening jump (CLS < 0.05)",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/", {
        width: 1350,
        height: 940,
        theme: "light",
        fontDelay: 700,
        init: () => {
          window.__cls = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
          }).observe({ type: "layout-shift", buffered: true });
        },
      });
      await page.waitForTimeout(1500);
      const cls = await page.evaluate(() => window.__cls);
      assert.ok(cls < 0.05, `CLS ${cls.toFixed(3)} with fonts arriving 700ms late`);
    },
  },
];
