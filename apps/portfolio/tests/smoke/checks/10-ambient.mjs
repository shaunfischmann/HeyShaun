// The starfield draws in dark only, and the serif accent font is wired up.
const litPixels = (page) =>
  page.evaluate(() => {
    const c = document.getElementById("bg-stars");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });

export default [
  {
    name: "ambient: stars draw in dark and the canvas is empty in light",
    run: async ({ open, assert }) => {
      assert.ok((await litPixels((await open("/en/", { theme: "dark" })).page)) > 50);
      assert.equal(await litPixels((await open("/en/", { theme: "light" })).page), 0);
    },
  },
  {
    name: "ambient: the serif font token is Cormorant Garamond",
    run: async ({ open, assert }) => {
      const { page } = await open("/en/");
      const font = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--font-serif"),
      );
      assert.match(font, /Cormorant/);
    },
  },
];
