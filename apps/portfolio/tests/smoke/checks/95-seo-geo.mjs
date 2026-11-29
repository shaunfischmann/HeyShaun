// SEO and GEO (search and answer engines): what the redesign must not lose against the live site, and
// the structured data, alt text and llms.txt that help engines understand and cite the portfolio.
import { readdirSync, readFileSync } from "node:fs";

const ART_COUNT = readdirSync(new URL("../../../src/assets/art/", import.meta.url)).filter((f) =>
  /\.(png|jpe?g|webp)$/i.test(f),
).length;
const SKILLS = JSON.parse(readFileSync(new URL("../../../src/data/SkillsData.json", import.meta.url), "utf8"));
const SITE = "https://heyshaun.fr";
const PERSON = `${SITE}/#person`;
const WEBSITE = `${SITE}/#website`;

const graphOf = (page) =>
  page.$$eval('script[type="application/ld+json"]', (scripts) =>
    scripts.flatMap((s) => {
      const data = JSON.parse(s.textContent);
      return data["@graph"] ?? [data];
    }),
  );

export default [
  {
    name: "seo: the home h1 names Shaun and his role, and the portrait has alt text",
    run: async ({ open, assert }) => {
      for (const [lang, role] of [
        ["en", "Technical Partnership Manager & Web Developer"],
        ["fr", "Partnership Manager Technique & Développeur Web"],
      ]) {
        const { page } = await open(`/${lang}/`);
        const r = await page.evaluate(() => ({
          h1s: [...document.querySelectorAll("h1")].map((h) => ({
            text: h.textContent.replace(/\s+/g, " ").trim(),
            width: h.getBoundingClientRect().width,
          })),
          alts: [...document.querySelectorAll(".portrait-img")].map((i) => i.alt),
        }));
        assert.equal(r.h1s.length, 1, `${lang}: ${r.h1s.length} h1`);
        assert.ok(
          r.h1s[0].text.includes("Shaun Fischmann") && r.h1s[0].text.includes(role),
          `${lang} h1: "${r.h1s[0].text}"`,
        );
        assert.ok(r.h1s[0].width > 200, `${lang}: the h1 isn't visible (${r.h1s[0].width}px wide)`);
        assert.ok(
          r.alts.length === 2 && r.alts.every((a) => a.includes("Shaun Fischmann")),
          `${lang} portrait alts: ${r.alts}`,
        );
      }
    },
  },
  {
    name: "seo: every skill on the globe is readable text, not only a label",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      // What assistive tech and text extractors read: the button's text without its decorative icon
      const nodes = await page.$$eval("#globe .gn", (bs) =>
        bs.map((b) => {
          const copy = b.cloneNode(true);
          copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
          return {
            text: copy.textContent.replace(/\s+/g, " ").trim(),
            name: b.dataset.name,
            label: b.getAttribute("aria-label"),
          };
        }),
      );
      assert.equal(nodes.length, SKILLS.length);
      for (const n of nodes) {
        assert.ok(n.text.startsWith(n.name), `skill "${n.name}" has text "${n.text}"`);
        assert.equal(n.label, null, `skill "${n.name}" still names itself through aria-label`);
      }
      assert.equal(
        await page.$$eval("#about h3", (hs) => hs.some((h) => /skills/i.test(h.textContent))),
        true,
        "no skills heading",
      );
    },
  },
  {
    name: "seo: every artwork in the homepage Drift has alt text exactly once",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const r = await page.$$eval("#drift .d-card", (cards) => {
        const alts = {};
        for (const c of cards) {
          alts[c.dataset.id] ??= [];
          const alt = c.querySelector("img").alt;
          if (alt) alts[c.dataset.id].push(alt);
        }
        return alts;
      });
      assert.equal(Object.keys(r).length, ART_COUNT);
      for (const [id, alts] of Object.entries(r))
        assert.equal(alts.length, 1, `${id}: ${alts.length} images with alt text`);
    },
  },
  {
    name: "seo: gallery images are described in the page's language",
    run: async ({ open, assert }) => {
      const altsOf = async (lang) => {
        const { page } = await open(`/${lang}/shaun-ai-gallery/`);
        return page.$$eval("#art-grid .still", (lis) =>
          Object.fromEntries(lis.map((li) => [li.dataset.artId, li.querySelector("img").alt])),
        );
      };
      const [en, fr] = [await altsOf("en"), await altsOf("fr")];
      for (const [id, alt] of Object.entries(en)) {
        assert.ok(alt.length >= 40, `${id}: "${alt}" is a title, not a description`);
        assert.notEqual(fr[id], alt, `${id}: the French page shows the English description`);
      }
    },
  },
  {
    name: "seo: timeline dates are machine-readable",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const dates = await page.$$eval("#timeline .card-date", (ps) =>
        ps.map((p) => ({
          text: p.textContent.trim(),
          datetime: p.querySelector("time")?.getAttribute("datetime") ?? null,
        })),
      );
      const dated = dates.filter((d) => /\d{4}/.test(d.text));
      assert.ok(dated.length >= 10, `${dated.length} dated cards`);
      for (const d of dated) assert.match(d.datetime ?? "", /^\d{4}-\d{2}$/, `"${d.text}" has datetime ${d.datetime}`);
    },
  },
  {
    name: "seo: structured data ties every page to one Person and one WebSite",
    run: async ({ open, assert }) => {
      for (const [path, type, crumbs] of [
        ["/en/", "ProfilePage", false],
        ["/fr/", "ProfilePage", false],
        ["/en/shaun-ai-gallery/", "ImageGallery", true],
        ["/fr/shaun-ai-gallery/", "ImageGallery", true],
        ["/en/credits/", "WebPage", true],
        ["/fr/legal-notice/", "WebPage", true],
      ]) {
        const { page } = await open(path);
        const graph = await graphOf(page);
        const lang = path.slice(1, 3);
        const person = graph.find((n) => n["@id"] === PERSON);
        const site = graph.find((n) => n["@id"] === WEBSITE);
        const node = graph.find((n) => n.url === `${SITE}${path}`);
        assert.ok(person && person["@type"] === "Person", `${path}: no Person ${PERSON}`);
        assert.ok(site && site["@type"] === "WebSite", `${path}: no WebSite ${WEBSITE}`);
        assert.ok(node, `${path}: no node for the page itself`);
        assert.equal(node["@type"], type, `${path} page type`);
        assert.equal(node.inLanguage, lang === "fr" ? "fr-FR" : "en-US", `${path} inLanguage`);
        assert.equal(node.isPartOf?.["@id"], WEBSITE, `${path} isPartOf`);
        if (type === "ProfilePage") assert.equal(node.mainEntity?.["@id"], PERSON, `${path} mainEntity`);
        assert.equal(
          graph.some((n) => n["@type"] === "BreadcrumbList"),
          crumbs,
          `${path} breadcrumb`,
        );
        assert.equal(person.alternateName, "Shaun.AI");
        assert.ok(person.knowsLanguage?.includes("zh"), `${path} knowsLanguage ${person.knowsLanguage}`);
        if (lang === "fr")
          assert.match(person.description, /développeur/i, "the French pages describe Shaun in English");
        if (type === "ImageGallery") {
          assert.equal(node.image?.length, ART_COUNT, `${path}: ${node.image?.length} ImageObjects`);
          for (const img of node.image) {
            assert.equal(img["@type"], "ImageObject");
            assert.ok(img.contentUrl?.startsWith(`${SITE}/_astro/`) && img.name && img.caption, JSON.stringify(img));
            assert.equal(img.creator?.["@id"], PERSON);
          }
        }
      }
    },
  },
  {
    name: "seo: the 404 carries no canonical, hreflang or structured data",
    run: async ({ open, assert }) => {
      const { page } = await open("/404.html");
      const r = await page.evaluate(() => ({
        canonical: document.querySelectorAll('link[rel="canonical"]').length,
        hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
        ld: document.querySelectorAll('script[type="application/ld+json"]').length,
        robots: document.querySelector('meta[name="robots"]')?.content,
      }));
      assert.deepEqual([r.canonical, r.hreflang, r.ld], [0, 0, 0], JSON.stringify(r));
      assert.match(r.robots, /noindex/);
    },
  },
  {
    name: "seo: the share image has alt text",
    run: async ({ open, assert }) => {
      const { page } = await open("/fr/");
      const r = await page.evaluate(() => ({
        og: document.querySelector('meta[property="og:image:alt"]')?.content,
        tw: document.querySelector('meta[name="twitter:image:alt"]')?.content,
      }));
      assert.ok(r.og && r.og === r.tw && r.og.includes("Shaun Fischmann"), JSON.stringify(r));
    },
  },
  {
    name: "geo: llms.txt matches the site (counts, canonical URLs, dates in order)",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const txt = await page.evaluate(() => fetch("/llms.txt").then((r) => r.text()));
      for (const url of txt.match(/https:\/\/heyshaun\.fr[^\s)]*/g) ?? []) {
        assert.ok(/\/$|\.(txt|xml)$/.test(url), `llms.txt links ${url} (redirects: canonical URLs end with /)`);
      }
      assert.match(
        txt,
        new RegExp(`\\b${ART_COUNT} (curated )?(AI )?artworks`),
        `llms.txt doesn't say ${ART_COUNT} artworks`,
      );
      assert.match(txt, /apimo\.heyshaun\.fr/, "llms.txt misses apimo.heyshaun.fr");
      const dates = [...txt.matchAll(/^- \*\*(\d{4}(?:-\d{2})?)\*\*/gm)].map((m) => m[1]);
      assert.deepEqual(dates, [...dates].sort(), `timeline out of order: ${dates.join(", ")}`);
    },
  },
];
