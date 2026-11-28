// Browser smoke suite: serves the built site (dist/client) and drives the installed Google Chrome.
// Usage: pnpm build && pnpm --filter @heyshaun/portfolio test:smoke
// Each module in ./checks/*.mjs default-exports an array of { name, run(ctx) }.
import { createServer } from "node:http";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const here = fileURLToPath(new URL(".", import.meta.url));
const ROOT = fileURLToPath(new URL("../../dist/client/", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

async function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const file = join(ROOT, clean.endsWith("/") ? join(clean, "index.html") : clean);
  if (!file.startsWith(ROOT)) return null;
  try {
    return (await stat(file)).isFile() ? file : null;
  } catch {
    return null;
  }
}

function startServer() {
  const server = createServer(async (req, res) => {
    const file = await resolveFile(req.url || "/");
    const target = file ?? join(ROOT, "404.html");
    try {
      const body = await readFile(target);
      res.writeHead(file ? 200 : 404, { "Content-Type": TYPES[extname(target)] || "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function main() {
  try {
    await stat(join(ROOT, "index.html"));
  } catch {
    console.error(`No build found at ${ROOT}. Run "pnpm build" first.`);
    process.exit(1);
  }

  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: "chrome" });
  let contexts = [];

  const ctx = {
    assert,
    // touch: phone-like context (tap, no hover). fontDelay: hold every web font back by that many ms,
    // so the fallback paints first (as on a slow network). block: URL globs that fail to load (e.g. a
    // script that errors out, fonts blocked by a privacy setting). init: extra script run before the page's own.
    async open(
      path,
      {
        width = 1440,
        height = 900,
        theme = "dark",
        reducedMotion = "no-preference",
        touch = false,
        fontDelay = 0,
        block = [],
        init,
      } = {},
    ) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion,
        hasTouch: touch,
        isMobile: touch,
      });
      contexts.push(context);
      if (fontDelay) {
        await context.route("**/*.woff2", async (route) => {
          await new Promise((r) => setTimeout(r, fontDelay));
          await route.continue();
        });
      }
      for (const glob of block) await context.route(glob, (route) => route.abort());
      if (init) await context.addInitScript(init);
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("theme", t);
        } catch {}
      }, theme);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error" && !m.text().includes("favicon")) errors.push(m.text());
      });
      await page.goto(baseUrl + path, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await frames(page);
      return { page, errors };
    },
    async scrollTo(page, y) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await frames(page);
    },
    async scrollThrough(page) {
      const [total, step] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight * 0.8]);
      for (let y = 0; y < total; y += step) await ctx.scrollTo(page, y);
      await ctx.scrollTo(page, 0);
    },
    async assertNoOverflow(page) {
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert.ok(sw <= iw + 0.5, `page scrolls sideways: scrollWidth ${sw} > innerWidth ${iw}`);
    },
  };

  // SMOKE_ONLY=10-ambient runs only check files whose name contains that text (handy while iterating)
  const only = process.env.SMOKE_ONLY;
  const files = (await readdir(join(here, "checks")))
    .filter((f) => f.endsWith(".mjs") && (!only || f.includes(only)))
    .sort();
  let failed = 0;
  let total = 0;
  for (const file of files) {
    const { default: checks } = await import(pathToFileURL(join(here, "checks", file)).href);
    for (const check of checks) {
      total++;
      try {
        await check.run(ctx);
        console.log(`✓ ${check.name}`);
      } catch (e) {
        failed++;
        console.log(`✗ ${check.name} — ${(e && e.message ? e.message : String(e)).split("\n")[0]}`);
      } finally {
        await Promise.all(contexts.map((c) => c.close().catch(() => {})));
        contexts = [];
      }
    }
  }

  await browser.close();
  server.close();
  console.log(`\n${total - failed}/${total} smoke checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
