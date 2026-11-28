# Cinematic redesign: design spec

Date: 2026-11-28
Status: design agreed through six mockup iterations, ready for planning
Reference mockup: [2026-11-28-cinematic-redesign-mockup.html](2026-11-28-cinematic-redesign-mockup.html) (version 6, also published as a private artifact). It is the visual and behavioural reference for every value below. Its `assets/…` image paths do not resolve from the repo, but its CSS and JS are the reference implementation.

## Goal

Redesign heyshaun.fr with the same identity and content, but a much better layout. The site is framed as a short film because Shaun makes AI short films. Every section uses the same depth language as the Drift gallery: far things are small, dim, blurred and slow; near things are big, sharp and fast.

## What stays

- The portrait (`dark-shaun-transparent.webp` / `light-shaun-transparent.webp`), the SF logo, the art collection and the timeline data (`EventsData.json`, `SkillsData.json`).
- The fonts Notable (the giant name and display titles), Oleo Script ("Hey, I'm" and "Let's connect"), Inter (body and UI) and Space Grotesk (still used by the credits, legal and 404 pages).
- The brand palette: violet `#6C5CE7`, cyan `#00CEC9` and the portrait's magenta. Dark and light themes both stay, with the theme set before first paint as it is today.
- EN and FR routes, SEO and the schema graph in `BaseLayout`.
- The `/[lang]/shaun-ai-gallery/` page with its full grid and holographic lightbox.
- The credits, legal notice and 404 pages, which pick up the new nav and footer automatically.
- **All existing copy, word for word**, from `packages/utils/translations/*.json` and `EventsData.json`: the hero title and subtitle, the bio, the timeline entries and tags, the skill names and descriptions, "Say hello!" and the contact text. The only new strings are listed in "New copy" below.

## What goes

- The left side rail navigation. The `Press Start 2P` coding font, which is replaced by Cormorant Garamond. The hero typing line.
- The zig-zag timeline. The homepage 3×3 art grid. The SVG waves footer.
- The ambient parallax orbs, the dot grid layer and the particle `BackgroundCanvas`, all replaced by the starfield described below.
- Things tried in the mockup and then rejected: the Orbit carousel, the "Also starring" list, the long About statement, chapter subtitles and the "hover to pause" Drift caption.

## Page structure (homepage)

| # | Section (id kept) | Treatment |
|---|---|---|
| 0 | Top bar | Floating pill. It is transparent over the hero and becomes glass once `scrollY > 40`. It holds the SF logo, the links `I About`, `II Journey`, `III Shaun.AI` and `Contact` (Roman numerals in Cormorant italic, violet), an EN/FR pill and the theme toggle. Phones keep today's mobile menu. The active link follows the section in view. |
| 1 | `#hero`: opening titles | A 175svh section with a sticky 100svh frame. It holds a 3D rig (perspective 1000px, origin 50% 45%) with layers at these depths: lens flare and halo at -520, `SHAUN` at -170, the portrait at 0, `Hey, I'm` and `FISCHMANN` at +150, and bokeh dust at +340. Each layer is scale-compensated `(1000 - z) / 1000` so its resting size is exact. Both name lines are fitted to the same width `min(1160, viewport - 2 × gutter)`. Moving the pointer turns the rig (rotateY ±5.5°, rotateX ±3.2°). Scrolling the pinned 75svh pushes the camera in by 270px, fades FISCHMANN, the dust and the billing, and fades the frame to `--bg` from 62% to 100% of the way. In dark mode, letterbox bars (5.5% of the frame height) retract by 45% of the way. The billing block (centred) holds the title in Cormorant italic with an Oleo `&`, the existing subtitle and two buttons ("Connect with me" jumps to the bottom, "Explore gallery" goes to the gallery page). A vertical "Scroll" cue appears on desktop. |
| 2 | `#about`: Chapter I "Who I am" | A chapter card, then two columns. On the left: "Partnership Manager @" plus the Apimo logo and the existing `bio_text`. On the right: a 3D skill globe (all `SkillsData` entries on a Fibonacci sphere, slow auto-spin at 0.2 rad/s that stops on hover, drag to rotate, far nodes dimmed and blurred). Below the globe are an info line (default "Skills, tools & passions. Drag to spin, hover a star."; on hover it shows the skill name and description) and the filters All, Tech, Creative and Hobby. Under both columns is a row of four big numbers: 12+, 60+, 500+, 4, each with its label and a vertical parallax speed of 0.06, -0.03, 0.09 and -0.015. |
| 3 | `#timeline`: Chapter II "The journey" | A chapter card, then a pinned sideways camera move (the section's height is the track's travel plus 100vh). Events run in chronological order. The first event (born, 1993) and a final "To be continued…" card are typographic title cards. Cards turn up to ±24°, move back up to 280px, and fade and blur once they are more than 0.6 half-viewports from the centre. One giant outlined year sits behind the cards. It drifts at 0.33× the active card's offset and crossfades (blur 12px, 0.35s) when the year changes. A HUD shows the current label, a progress bar and "Now". |
| 4 | `#art`: Chapter III "Shaun.AI" | A chapter card with ".AI" outlined in violet, a "@shaun.ai" button and an "Explore more works" button (to the gallery page). Below them is Drift: three lanes (back, mid and front) with the settings in the table below. Rows loop endlessly and never pause on hover. Front cards tilt (±8° / ±6°), scale to 1.07 and show a holographic glare under the pointer. Clicking any card opens the shared lightbox. Under the lanes is the caption "Click any piece to open it". |
| 5 | `#contact`: finale | "Let's connect" in Oleo, then "Say hello!" in Notable, fitted on one line on desktop and split into two fitted lines below 640px. Then the existing subtitle, an email pill with a copy button, and GitHub, LinkedIn and Instagram buttons. A planet horizon (a circle `max(1900px, 210vw)` wide with a glowing rim) rises 180px into place as the section arrives. End credits sit on the planet surface, then a legal line. This is the shared footer on every page. |

Drift lane settings:

| Lane | Card height | Gap | Loop time | Opacity | Blur | Scroll parallax (x, y) |
|---|---|---|---|---|---|---|
| Back | `clamp(90px, 9vw, 135px)` | 12px | 210s | 0.45 | 2.4px | 0.05, 0.12 |
| Mid | `clamp(140px, 14vw, 205px)` | 16px | 135s | 0.8 | 0.7px | 0.13, 0.05 |
| Front | `clamp(200px, 22vw, 310px)` | 24px | 90s | 1 | none | 0.28, -0.05 |

### Chapter cards

A chapter card is an eyebrow that says only "Chapter I", "Chapter II" or "Chapter III" (Cormorant italic, violet, with a hairline on each side), above a Notable title at `clamp(52px, 10.5vw, 160px)`. There is no subtitle. It flies in from depth driven by its distance from the viewport: `translateZ` from -340 to 0, `rotateX` from 30° to 0, blur from 10px to 0, letter-spacing from 0.22em to 0, opacity from 0.08 to 1. As it leaves upward it keeps coming toward the camera (z +160, blur +4px, opacity to 0.15). "Say hello!" uses the same motion.

Other content blocks marked `data-rise` lift into place: y from 70px to 0, z from -160 to 0, rotateX from 12° to 0, opacity from 0.12 to 1. Everything is at rest and fully visible once it reaches the top 55% of the viewport.

## Ambient layers (all pages)

- A fixed starfield canvas, drawn in dark mode only. It has `round(w × h / 4000)` stars, 8% of them big, each with a slow twinkle and a vertical scroll parallax of 0.015 to 0.08 per star, wrapping at the viewport height. It redraws at about 20fps only while the tab is visible.
- Three fixed nebula glows (violet, cyan, magenta), a vignette (dark only), a film grain overlay (opacity 0.06) and a 22px dot grid in light mode only.

## Typography

- Display: Notable, for the name, chapter titles, numbers and "Say hello!".
- Script: Oleo Script, for "Hey, I'm" and "Let's connect".
- Serif accent: **Cormorant Garamond** (500/600 regular, 400–600 italic), new and replacing Press Start 2P. It is used for the nav numerals, chapter eyebrows, the hero title, card dates, the HUD label, the lightbox caption and the credit values.
- UI and body: Inter. Labels are uppercase, 11px, letter-spacing 0.3em.

## Colour tokens (added to both theme blocks in `global.css`)

| Token | Dark | Light |
|---|---|---|
| `--cine-bg` | `#07070c` | `#f3f2f7` |
| `--cine-name` | `#f2eadf` | `#1f1e27` |
| `--cine-violet` | `#9384ff` | `#5a49d6` |
| `--cine-cyan` | `#2ad8d2` | `#0a8f8b` |
| `--cine-pink` | `#e46bcc` | `#b8379a` |
| `--cine-card` | `rgba(17,17,26,.92)` | `rgba(255,255,255,.94)` |
| `--cine-line` / `--cine-line-2` | `rgba(190,190,255,.10)` / `.20` | `rgba(40,36,80,.10)` / `.18` |
| `--cine-glow-v` / `-c` / `-p` | `rgba(108,92,231,.34)` / `rgba(0,206,201,.18)` / `rgba(226,99,201,.18)` | `.16` / `.14` / `rgba(255,140,200,.18)` |
| `--cine-flare` / `--cine-flare-soft` | `rgba(120,245,240,.95)` / `rgba(42,216,210,.45)` | `rgba(130,110,255,.55)` / `.22` |
| `--cine-dust` (rgb triplet) | `210, 235, 255` | `90, 73, 214` |
| `--cine-star` (rgb triplet) | `232, 230, 255` | `40, 36, 80` |
| `--cine-letterbox` | `#000` | `transparent` |
| `--cine-vignette` | `rgba(0,0,0,.7)` | `transparent` |
| `--cine-planet-a` / `-b` | `#1c1a3a` / `#07070c` | `#e6e2fb` / `#f3f2f7` |
| `--cine-rim` | `rgba(110,236,230,.85)` | `rgba(108,92,231,.55)` |
| `--cine-year-stroke` | `rgba(190,190,255,.18)` | `rgba(40,36,80,.12)` |
| `--cine-is-dark` | `1` | `0` |

## New copy (EN / FR; FR to be proofread by Shaun)

| Key | EN | FR |
|---|---|---|
| `nav.about` / `nav.timeline` / `nav.art` | About / Journey / Shaun.AI | À propos / Parcours / Shaun.AI |
| `chapter.one` / `two` / `three` | Chapter I / Chapter II / Chapter III | Chapitre I / Chapitre II / Chapitre III |
| `about.chapter_title` | Who I am | Qui je suis |
| `about.globe_hint` | Drag to spin, hover a star. | Faites tourner, survolez une étoile. |
| `about.filter_all` | All | Tous |
| `about.stat_years` / `stat_api` / `stat_partners` / `stat_languages` | Years at Apimo / API integrations built / Partners mapped / Languages spoken | Ans chez Apimo / Intégrations API réalisées / Partenaires référencés / Langues parlées |
| `timeline.chapter_title` | The journey | Le parcours |
| `timeline.now` | Now | Maintenant |
| `timeline.to_be_continued` | To be continued… | À suivre… |
| `timeline.cat_work` / `cat_milestone` | Work / Milestone | Travail / Étape |
| `art.drift_hint` | Click any piece to open it | Cliquez sur une œuvre pour l'ouvrir |
| `footer.credit_written` | Written, directed & coded by | Écrit, réalisé et codé par |
| `footer.credit_vfx` | Visual effects | Effets visuels |
| `footer.credit_built` / `credit_built_value` | Built with / Astro, Cloudflare & some help from AI | Réalisé avec / Astro, Cloudflare et un peu d'aide de l'IA |
| `footer.credit_location` / `credit_location_value` | Filmed on location / The south of France | Tourné en décor naturel / Le sud de la France |
| `footer.credits_link` / `back_to_opening` | Credits / Back to the opening | Crédits / Retour au générique |

## Motion, accessibility and performance rules

- One `requestAnimationFrame` scroll loop for the whole page, fed by measurements cached on load, on resize and after `document.fonts.ready`. Every other loop (globe, dust, stars, pointer easing) runs only while its element is on screen and the tab is visible, then stops.
- Animate only `transform`, `opacity`, `filter` and custom properties. Never animate layout properties. The one exception is letter-spacing on the chapter titles.
- `prefers-reduced-motion: reduce` turns off pins, camera moves, auto-spin, twinkle and Drift. The hero is 100svh and static, the timeline becomes a native horizontal scroller with snap, and the Drift lanes become horizontal scrollers.
- No horizontal page scroll at any width from 360px up. Side gutter `clamp(16px, 4vw, 40px)`.
- Keyboard: nav, buttons, globe nodes and front Drift cards are focusable with a visible focus ring. The lightbox opens with Enter, closes with Escape and returns focus to where it was.
- No new runtime dependencies. Test tooling only: `playwright-core`, driving the installed Google Chrome.
- Keep the existing performance behaviour: only the current theme's portrait is preloaded, and the other one loads when someone approaches the theme toggle.
