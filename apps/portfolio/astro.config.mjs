import { defineConfig, fontProviders, sharpImageService } from "astro/config";
import sitemap from "@astrojs/sitemap";
import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  site: "https://heyshaun.fr",
  output: "static",
  trailingSlash: "always", // Cloudflare serves /page/ and 308-redirects /page
  adapter: cloudflare({
    imageService: "compile", // Explicitly disable Cloudflare Images
  }),
  image: {
    service: sharpImageService(), // Uses Sharp locally during pnpm build
  },
  compressHTML: true,
  build: {
    // ~12 KB gzipped in all: inlining beats three render-blocking requests on mobile
    inlineStylesheets: "always",
  },
  vite: {
    build: {
      cssCodeSplit: true,
    },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Space Grotesk",
      cssVariable: "--font-heading",
      weights: ["600 700"],
      styles: ["normal"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-body",
      weights: ["400 700"],
      styles: ["normal"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Notable",
      cssVariable: "--font-hero",
      styles: ["normal"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Oleo Script",
      cssVariable: "--font-script",
      styles: ["normal"],
      fallbacks: ["cursive", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Cormorant Garamond",
      cssVariable: "--font-serif",
      weights: ["400 600"],
      styles: ["normal", "italic"],
      fallbacks: ["Garamond", "Times New Roman", "serif"],
    },
  ],
  i18n: {
    defaultLocale: "en",
    locales: ["en", "fr"],
    routing: {
      prefixDefaultLocale: true,
    },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: "en",
        locales: {
          en: "en",
          fr: "fr",
        },
      },
      filter: (page) =>
        page !== "https://heyshaun.fr/" &&
        !page.endsWith("https://heyshaun.fr/credits/") &&
        !page.endsWith("https://heyshaun.fr/legal-notice/") &&
        !page.endsWith("https://heyshaun.fr/shaun-ai-gallery/"),
    }),
  ],
});
