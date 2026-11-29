// /llms.txt: a plain-text summary of the site for LLM crawlers and answer engines (llmstxt.org).
// Generated at build time so its figures (years, integrations, partners, artworks) always match the pages.
import type { APIRoute } from "astro";
import { getArtworks } from "../lib/artworks";
import { API_INTEGRATIONS, PARTNERS, PARTNER_COUNTRIES, yearsAtApimo } from "../lib/facts.ts";

export const GET: APIRoute = async () => {
  const artworks = await getArtworks();
  const built = new Date().toISOString().slice(0, 10);
  const years = yearsAtApimo();
  const body = `# Shaun Fischmann

> Partnership Manager and developer at Apimo (since 2013): ${years}+ years in PropTech, real estate CRMs, API integrations and web development. Based in the south of France. Creates generative AI art and short films as Shaun.AI.

Last updated: ${built}

## Profile & Contact

- **Name**: Shaun Fischmann (artist name: Shaun.AI)
- **Role**: Partnership Manager & Developer @ [Apimo](https://www.apimo.com), a real estate CRM
- **Location**: South of France
- **Languages**: English, French, Spanish, Chinese
- **Website**: https://heyshaun.fr/
- **Contact**: contact@heyshaun.fr
- **LinkedIn**: https://www.linkedin.com/in/sfischmann/
- **GitHub**: https://github.com/shaunfischmann
- **Instagram**: https://www.instagram.com/shaun.ai/

## Overview

Shaun bridges software engineering and partnerships in PropTech. After tens of thousands of commits and millions of lines of code at Apimo, he leads the integration lifecycle of its partner ecosystem (real estate portals, MLS, AI services and PropTech vendors) while staying hands-on with API architecture, full-stack development and technical specifications.

Key figures shown on the site: ${years}+ years at Apimo, ${API_INTEGRATIONS} API integrations built, ${PARTNERS} partners mapped, ${PARTNER_COUNTRIES} countries covered.

Alongside engineering, he creates generative AI artworks and experimental short films as **Shaun.AI**.

## Skills (as listed on the site)

- **Backend & data**: PHP (${years}+ years), Symfony, MySQL (schema modeling & optimization), Apache, Nginx
- **APIs & PropTech**: REST APIs (${API_INTEGRATIONS} integrations), PropTech CRM architecture (real estate platforms), OpenAI API integration & prompt engineering
- **Tools**: Git, GitHub, Postman, Asana, jQuery
- **Web**: Astro (this website), HTML, CSS, JavaScript
- **AI & creative**: AI art (generative prompting & diffusion), Gemini, Mistral AI, Claude, DaVinci Resolve, Adobe Creative Suite (Photoshop, Illustrator, Premiere Pro), photography (learning)
- **Hobbies**: chess, travel & food, financial investment, gaming

## Timeline

- **1993-09**: Born; grew up mainly in France and Malaysia.
- **2013-10**: Joined Apimo as a Web Developer: real estate CRM applications, PHP Symfony/MySQL backend services and property synchronization feeds.
- **2014**: Licence (bachelor's degree) in Networks & Telecommunications, University of Sophia-Antipolis.
- **2017-11**: Project Manager at Apimo: white-label projects for key local and international accounts, onboarding, technical consulting and leading developers.
- **2018-02**: First industry conference, Property Portal Watch in Bangkok; went on to represent Apimo at international real estate events.
- **2022-12**: Partnership Manager at Apimo: technical partnerships, integration lifecycles and API partner ecosystems, still hands-on in code.
- **2023-09**: First skydive.
- **2023-12**: Launched [@shaun.ai](https://www.instagram.com/shaun.ai/) on Instagram for generative AI art.
- **2024-02**: Competed in Runway's GEN:48 48-hour AI short film contest with *Burning Canyons*; also made *Beyond Dreams*.
- **2024-06**: Commissioned by La Banque Postale for its I.Artistes Challenge, won by public vote; then a FOOH (fake out-of-home) online campaign featured on Brut.
- **2026-08**: Built this multilingual portfolio with Astro and AI tools.
- **2026-09**: Launched [apimo.heyshaun.fr](https://apimo.heyshaun.fr/), a constellation of Apimo's ${PARTNERS} integrations (portals, MLS and PropTech tools) in six languages.

## Site structure

The homepage is laid out like a short film:

- **Opening titles**: name, role and a short introduction.
- **Chapter I, Who I am**: bio, a 3D globe of skills, tools and passions, key figures.
- **Chapter II, The journey**: the timeline above.
- **Chapter III, Shaun.AI**: a moving preview of the AI art gallery.
- **Say hello**: contact details and end credits.

## Pages

- [Homepage (EN)](https://heyshaun.fr/en/) · [Accueil (FR)](https://heyshaun.fr/fr/)
- [Shaun.AI gallery (EN)](https://heyshaun.fr/en/shaun-ai-gallery/) · [Galerie Shaun.AI (FR)](https://heyshaun.fr/fr/shaun-ai-gallery/): ${artworks.length} curated AI artworks, each with a description, opening in a lightbox.
- [Credits (EN)](https://heyshaun.fr/en/credits/) · [Crédits (FR)](https://heyshaun.fr/fr/credits/): open-source libraries, tools and design inspirations.
- [Legal notice (EN)](https://heyshaun.fr/en/legal-notice/) · [Mentions légales (FR)](https://heyshaun.fr/fr/legal-notice/): publisher, hosting, privacy (cookie-free Cloudflare Web Analytics).
- [Sitemap](https://heyshaun.fr/sitemap-index.xml)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
