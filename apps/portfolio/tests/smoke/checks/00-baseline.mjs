// Every page, desktop and phone, both themes: no errors and never any sideways scroll.
const PAGES = ["/en/", "/fr/", "/en/shaun-ai-gallery/", "/en/credits/", "/en/legal-notice/", "/404.html"];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

export default PAGES.flatMap((path) =>
  VIEWPORTS.flatMap((vp) =>
    ["dark", "light"].map((theme) => ({
      name: `${path} ${vp.width}px ${theme}: loads without errors and never scrolls sideways`,
      run: async ({ open, scrollThrough, assertNoOverflow, assert }) => {
        const { page, errors } = await open(path, { ...vp, theme });
        await scrollThrough(page);
        await assertNoOverflow(page);
        assert.deepEqual(errors, []);
      },
    })),
  ),
);
