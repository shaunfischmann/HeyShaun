// Round 7: timeline card links are clickable; gallery images carry license metadata (Search Console).
const SITE = "https://heyshaun.fr";

export default [
  {
    name: "round 7: every timeline link can be clicked while its card is on screen (desktop and phone)",
    run: async ({ open, scrollTo, assert }) => {
      for (const vp of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        const { page } = await open("/en/", vp);
        const [start, end] = await page.evaluate(() => {
          const hz = document.getElementById("timeline-hz");
          const top = hz.getBoundingClientRect().top + scrollY;
          return [top, top + hz.offsetHeight - innerHeight];
        });
        const clickable = new Set();
        const all = await page.$$eval("#timeline .ev-link", (ls) => ls.map((a) => a.href));
        for (let y = start; y <= end; y += 120) {
          await scrollTo(page, y);
          const hits = await page.evaluate(() =>
            [...document.querySelectorAll("#timeline .ev-link")]
              .filter((a) => {
                const b = a.getBoundingClientRect();
                if (b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight) return false;
                const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
                return top === a || a.contains(top);
              })
              .map((a) => a.href),
          );
          hits.forEach((h) => clickable.add(h));
        }
        const dead = all.filter((h) => !clickable.has(h));
        assert.deepEqual(dead, [], `${vp.width}px: never clickable: ${dead.join(", ")}`);
      }
    },
  },
  {
    name: "round 7: gallery images name their license and how to license them",
    run: async ({ open, assert }) => {
      for (const lang of ["en", "fr"]) {
        const { page } = await open(`/${lang}/shaun-ai-gallery/`);
        const images = await page.$$eval(
          'script[type="application/ld+json"]',
          (ss) =>
            ss.flatMap((s) => JSON.parse(s.textContent)["@graph"] ?? []).find((n) => n["@type"] === "ImageGallery")
              ?.image ?? [],
        );
        const target = `${SITE}/${lang}/legal-notice/#intellectual-property`;
        assert.ok(images.length > 0, `${lang}: no ImageObjects`);
        for (const img of images) {
          assert.equal(img.license, target, `${lang} ${img.name}: license ${img.license}`);
          assert.equal(
            img.acquireLicensePage,
            target,
            `${lang} ${img.name}: acquireLicensePage ${img.acquireLicensePage}`,
          );
        }
        const legal = await open(`/${lang}/legal-notice/`);
        const section = await legal.page.evaluate(
          () => document.getElementById("intellectual-property")?.textContent ?? "",
        );
        assert.match(
          section,
          /contact@heyshaun\.fr/,
          `${lang}: the intellectual property section doesn't say how to ask`,
        );
      }
    },
  },
];
