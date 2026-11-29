// Round 5: the stacked "SAY / HELLO!" lines get room between them on phones; 80+ API integrations.
import { ink } from "./93-feedback-2.mjs";

export default [
  {
    name: "round 5: the stacked SAY / HELLO! lines don't touch on phones",
    run: async ({ open, assert }) => {
      for (const vp of [
        { width: 390, height: 844 },
        { width: 360, height: 780 },
      ]) {
        const { page } = await open("/en/", { ...vp, reducedMotion: "reduce" });
        await page.evaluate(`window.__ink = ${ink.toString()}`);
        const lines = await page.evaluate(() =>
          [...document.querySelectorAll("#say span")].map((s) => window.__ink(s)),
        );
        assert.equal(lines.length, 2, `${vp.width}px: ${lines.length} lines`);
        const gap = lines[1].top - lines[0].bottom;
        const need = Math.max(8, 0.08 * Math.min(lines[0].size, lines[1].size));
        assert.ok(gap >= need, `${vp.width}px: ${gap.toFixed(1)}px between SAY and HELLO! (needs ${need.toFixed(1)})`);
      }
    },
  },
  {
    name: "round 5: 80+ API integrations everywhere the figure appears",
    run: async ({ open, assert }) => {
      for (const lang of ["en", "fr"]) {
        const { page } = await open(`/${lang}/`, { reducedMotion: "reduce" });
        const r = await page.evaluate(() => ({
          stats: [...document.querySelectorAll("#about .stat-n")].map((s) => s.textContent.trim()),
          text:
            document.body.innerText +
            " " +
            [...document.querySelectorAll("#globe .gn")].map((b) => b.textContent).join(" "),
        }));
        assert.ok(r.stats.includes("80+"), `${lang} stats: ${r.stats.join(", ")}`);
        assert.ok(!/\b60\+|\b60 (API|intégrations)/.test(r.text), `${lang}: the old 60 figure is still on the page`);
      }
    },
  },
];
