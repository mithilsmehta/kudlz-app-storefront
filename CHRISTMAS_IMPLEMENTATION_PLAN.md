# KUDLZ Christmas 2026 — Homepage Implementation Plan

Campaign: **Christmas with Your Fur Babies** · Tagline: **Santa Paws is Coming to Town!**
Scope: **the homepage (`/`) only.** Every other route stays as it is today.

---

## 1. Audit findings (Phase 1)

### 1.1 Stack
| Area | Finding |
|---|---|
| Framework | Next.js 15.5 App Router, React 18.3, TypeScript, Tailwind 3.4 + CSS modules |
| Animation | `framer-motion` 11 is installed. The homepage itself uses CSS keyframes, rAF frame sequences (`lib/frameAnimation.ts`, `ReferenceAnimation.tsx`) and IntersectionObserver |
| Commerce | Medusa v2 through `lib/api.ts` (`getCoupons`, `getDeliverySummary`, `loadCatalogue`, `registerForKarma`), proxied at `/api/medusa` |
| CMS | Strapi (`lib/strapi.ts`), 60 s revalidate. Homepage copy uses `useHomeCopy()` keys, so **any new copy key can be overridden in Strapi without a release** |
| Icons | `lucide-react`, plus `components/icons` |
| Tests | `node --test src/lib/*.test.mts` (7 files, all pass), `next lint`, `tsc`, `npm run check:h1` |

### 1.2 Homepage route
* No `[countryCode]` segment. The homepage is exactly **`/`** (`src/app/page.tsx`, a server component, ISR 60 s) and it renders `components/home/HomeClient.tsx` (client).
* So **we never need to detect the homepage inside shared components.** Everything festive mounts from `HomeClient`, which only exists on `/`. A client navigation away unmounts `HomeClient`, and React removes every festive node, portal, listener and timer with it.

### 1.3 Global chrome (root `app/layout.tsx`)
| Element | Selector used for decoration | Notes |
|---|---|---|
| Charwaha announcement bar | — (not decorated) | navy, scrolls away |
| Desktop header | `nav[aria-label="Main navigation"]` (`TopNav`, `position: sticky; z-index: 40`, ≥768 px) | 62 px primary row + 46 px category row; `--hh` var |
| Desktop logo | `nav[aria-label="Main navigation"] a[href="/"] img` | 154 px wide |
| Mobile header | `#main`'s previous sibling `div[data-home-vision-surface].md\:hidden` (`relative z-[41]`) | logo 117 px |
| Footer | `footer` (`Footer.tsx`, `position: relative`, navy `bg-kudlz-primary`) | rendered via `NativeFooter` |

The header and footer files are **not edited**. Their homepage decorations are React portals owned by the festive layer inside `HomeClient`, so they cannot exist on another route.

### 1.4 Brand tokens (from `globals.css` and `Home.module.css`)
| Token | Value | Christmas use |
|---|---|---|
| `--navy` / `--k-primary` | `#00025A` | outlines, gift boxes, sleigh, ink |
| `--navy-2` | `#1B1F80` | shading |
| `--orange` | `#FF7B00` | ribbons, baubles, light bulbs, primary accent |
| `--o400` / `--o300` / `--o100` / `--o50` | `#FF9A3D` / `#FFB870` / `#FFD8B0` / `#FFF3E6` | warm glow, gold, highlights |
| `--sky` | `#9CC3FF` | snow, cool bulbs |
| `--paper` / `--mist` / `--tint` | `#FFFDF8` / `#F2F3F8` / `#ECEDF7` | snow, fur trims |
| Complementary accents (new, used sparingly) | berry `#D9364A`, pine `#1E6B52` / `#2F8A68` | Santa hat/suit, tree and garland needles only |
| Type | `--font-display` (headings), `--font-body` | reused; no new fonts |
| Radii | `--r-sm 14` / `--r 22` / `--r-lg 32` / `--r-xl 44` (squircle where supported) | reused |

### 1.5 Homepage sections (in render order)
| # | Section | DOM anchor | Data source |
|---|---|---|---|
| 0 | Day journey thread (fixed rail) | `#thread` portal in `body` | static |
| 1 | Hero (pet personalisation, Dog/Cat, name chip, reactive pet rigs) | `#welcome .hero-card`, `.hero-stage`, `.hero-pet` | Strapi + localStorage + account pets |
| 2 | Shop by pet (dog-tug / cat-yarn frame animations) | `#pets .pet-card` | Strapi |
| 3 | Product showcase | `.wrap > ProductShowcase` | Medusa catalogue |
| 4 | Offers / coupons / free-delivery meter | `#offers .offers-panel`, `li.ticket` | **Medusa** `getCoupons`, `getDeliverySummary` |
| 5 | Day overview + Breakfast, Lunch, Evening walk | `#morning`, `#lunch`, `#sunset` (`DaytimeChapters`) | Medusa catalogue/orders, Strapi guides |
| 6 | Celebrate (**existing Diwali block**: kurtas copy, "Throw marigolds" burst, festive-pair photo) | `#dusk .festive` (`DayChapters`) | Medusa catalogue (regex filter) |
| 7 | Night / Give back + **KUDLZ Karma** form + programs + Charwaha ecosystem | `#night`, `#karma`, `.programs` | Medusa `registerForKarma` |
| 8 | Help / FAQ | `#care` (`HomeHelp`) | Strapi |

Viewing modes: `ActivePetContext` → `petView` (`dogs` / `cats` / `null`, which means Parent) and `petVision`; HomeClient mirrors this to `html[data-home-vision]`.

### 1.6 Existing festive / Diwali code
* `DayChapters.tsx` Celebrate block: copy "Diwali kurtas and lehengas…", button **"Throw marigolds"** → `.zip-marigolds` petal burst (26 `<i>`, 2 s, reduced-motion aware), product filter `/kurta|lehenga|sherwani|frock|ethnic|festive/`.
* `Header.tsx` / `profile-design/*` season card: not on the homepage, so untouched.
* There is no seasonal or feature-flag system beyond `lib/features.ts` (one constant).

### 1.7 Assets
`public/images` (21 MB), `public/profile-design` (25 MB). Reusable characters: `pets/dog-sit.webp`, `pets/cat-sit.webp`, `pets/dog-curled.webp`, `scenes/night-dog/*` (separate head sprite), `photos/festive-pair.webp`. There are no Christmas assets today.

### 1.8 Environment limits found during the audit
* Local `.env.local` points Medusa at `localhost:9000` and Strapi at `localhost:1337`. **Neither is running and Docker is stopped.** There is no staging backend URL in this repository. Pages render with their built-in CMS fallbacks and an empty catalogue, so verification with live data (coupons, products, Karma submission) needs the staging stack. See §8.
* The "Christmas frontend prototype" and the backend repository are not in this workspace.
* A production build needs `NEXT_PUBLIC_BASE_URL`. Local runs pass `http://localhost:8000` inline.

### 1.9 Baseline
Captured with headless Chrome against a production build (`next start`): `docs/christmas/screenshots/baseline/` (homepage at 1440 and 390 px, plus `/dog /cat /products /product/sample /offers /cart /checkout /shop-by-brand /faq`). Metrics are in `before-report.json` and summarised in `CHRISTMAS_PERFORMANCE_REPORT.md`.

---

## 2. Architecture

```
src/lib/seasonal.ts                     ← config + pure activation logic (no React, no assets)
src/lib/seasonal.test.mts               ← date-window / flag tests (node --test)
src/components/seasonal/
  SeasonContext.tsx                     ← tiny context: useSeason() → { season, features, intensity, campaign, christmas }
  christmas/                            ← everything heavy; loaded ONLY by a dynamic import() from HomeClient
    ChristmasHome.tsx                   ← orchestrator + every section's decorations (header, hero, pets, offers,
                                          journey, celebrate, night, footer) and the rig-driven hero hat
    styles.ts                           ← the whole festive stylesheet as a string (kzx- classes), rendered as
                                          <style data-kz-festive> by ChristmasHome
    anchors.tsx                         ← DomWatch / Anchor / AnchorAll: portal hosts in existing DOM, re-query on
                                          mutation, pause offscreen, restore any style they touched
    effects.tsx                         ← LightString, Snowfall, Burst, SantaFlight, useSeasonRoot
    art.tsx                             ← inline animated SVG: ChristmasTree, SantaSleigh
public/seasonal/christmas/*.svg         ← static artwork, used as background-image spans; referenced nowhere else
```

**Why these choices (found during the build):**
* *Plain `import()` in an effect, not `next/dynamic`, and styles as a string, not a CSS module.* A lazily imported CSS module made webpack add its CSS-chunk loader to the runtime that **every** route loads (+~0.5 KB on all pages). With the CSS inside the lazy JS chunk, the only change other routes see is the chunk-name map entry in the runtime (+18–20 B).
* *Background-image spans, not `<img>`.* The homepage styles its own images broadly (`.hero-pet img { inset: 0; width: 100% }`), which stretched `<img>` overlays.
* *No Tailwind tokens in the festive files.* Tailwind scans `src/**`; words such as `drop-shadow` or `ease-in` in a string would generate global utilities. The festive files avoid them, and the global CSS is byte-identical with and without them.

### 2.1 Activation (homepage-only by construction)
1. `app/page.tsx` (server) calls `resolveSeason(new Date())` and passes `season` to `HomeClient`. Because `/` is ISR (60 s), the date window is evaluated server-side and the **seasonal copy is in the first HTML**, so copy swaps cause no CLS. The page returns to the original copy within one revalidation of the campaign end.
2. `HomeClient` wraps its tree in `<SeasonProvider>` and, only when `season === "christmas"`, loads `import("@/components/seasonal/christmas/ChristmasHome")` in an effect and renders it. The JS chunk (styles included) and every SVG are requested **only** from the homepage, and only during the campaign.
3. `ChristmasHome` sets `html[data-kz-season="christmas"]` on mount and removes it on unmount. Every selector that touches existing markup is prefixed with that attribute, so CSS that stays in memory after a client navigation is inert.
4. All decorations are `aria-hidden`, `pointer-events: none` (except the two intentional interactions), and `position: absolute/fixed` inside anchors that are already `position: relative`. They take no layout space.

### 2.2 Configuration (Phase 10)
`lib/seasonal.ts` exports `CHRISTMAS_2026`:
* `start: 2026-12-15T00:00+05:30`, `end: 2027-01-03T00:00+05:30` (exclusive; that is through Jan 2 IST).
* `features`: `headerLights, logoHat, santaSleigh, tree, giftBoxes, streamers, snowfall, petAccessories, seasonalContent, offersDecor, journeyDecor, footerDecor`.
* `intensity`: `full | calm | minimal` (snow density, sleigh frequency, light animation).
* `device`: per-breakpoint overrides (mobile: fewer flakes, smaller sleigh, no hero tree under 420 px).
* `santa`: `firstDelayMs`, `intervalMs`, `maxPerSession`.

Environment overrides (build-time `NEXT_PUBLIC_*`, documented in `CHRISTMAS_THEME_CONFIGURATION.md`):
`NEXT_PUBLIC_SEASONAL_THEME=auto|on|off`, `NEXT_PUBLIC_SEASONAL_START`, `NEXT_PUBLIC_SEASONAL_END`, `NEXT_PUBLIC_SEASONAL_DISABLE=feature,feature`, `NEXT_PUBLIC_SEASONAL_INTENSITY`, `NEXT_PUBLIC_SEASONAL_PREVIEW=1` (staging only: enables `?season=christmas|off`).

**Medusa admin evaluation:** Medusa holds commerce data. Seasonal theme storage would need a custom module, an API route and an admin widget in the backend repository, which is not in this workspace and is out of proportion for 12 booleans. Strapi already drives homepage copy: every new festive string uses a `useHomeCopy()` key (`christmas.*`), so marketing can change the copy in Strapi today with **no backend change**. On/off and dates use env flags.

### 2.3 Reuse over duplication
* The Celebrate block keeps its Diwali implementation intact. In Christmas mode the same component swaps copy, the button ("Make it snow") and the burst (snow instead of marigolds) behind `useSeason()`. With the season off, the exact original renders.
* Existing characters (the hero dog and cat rigs, the festive-photo pair, the "Goodnight" pet, the sunset sticker) get hats and scarves as overlays. Original images and rig files are never modified.
* The hero pets are same-origin WebGL rigs (`public/profile-design/pets/*-reactive.html`) whose heads turn toward the pointer and hop. The hero Santa hat reads the head's live transform every frame (`__dog.evaluate(...).world("head")`; for the cat, its published `state` and the same head formula) so it stays on the crown while the head moves. The loop runs only while the hero is on screen and the tab is visible.
* Existing reduced-motion, offscreen-pause and `document.hidden` patterns are mirrored.

---

## 3. Decoration map

| Area | Decorations | Desktop placement | Mobile placement |
|---|---|---|---|
| Header (desktop) | Fairy-light string (staggered glow), holly swags with baubles at both ends, small Santa hats on the two pets drawn inside the logo (cat in the "U", dog in the "L"). (Hanging ornaments were tried and removed: they dangled onto the hero pet's hat.) | absolute on the nav's bottom edge; no height change | — |
| Header (mobile) | Light string along the top of the mobile header row, hat on logo | absolute in the `md:hidden` header row | bulb count by width |
| Hero | Decorated tree (lights twinkle) beside the pet, paw-print gift boxes and candy cane at the pet's feet, CSS snowfall, Santa hat that rides the pet's head (turns, tilts and hops with it) + scarf, greeting chip "Santa Paws is coming to town!" / "Merry Christmas, {name}!", star/snowflake burst on stage tap | inside `.hero-card` / `.hero-stage` / `.hero-pet` | tree and cane hidden < 420 px; greeting hidden at 901–1239 px (no free space beside the form); fewer flakes |
| Santa sleigh | Santa + 2 reindeer + sleigh with gifts/bone/fish toy, occasional flight across the viewport | fixed under the header; first after 9 s, then every 75 s, max 3 per session, only when visible | smaller, lower path |
| Shop by pet | Corner ribbon "Santa Paws", small gift box, candy cane, snowflake/star pattern behind the art | inside each `.pet-card` (z under the art) | scaled |
| Offers | Heading "Unwrap Christmas Happiness.", gift-wrap ribbons in the panel padding + bow, gift stack and bell above the panel, candy-stripe ticket edge, gift whose lid lifts on ticket hover/focus | `.offers-panel`, `#offers > .wrap`, each `li.ticket` | ≤ 1100 px ribbons/bow move to the right edge; ≤ 767 px ticket gift moves to the bottom-right corner, bell hidden |
| Breakfast | Pine sprig + bauble corner, warm glow behind the bowl | `#morning` | corner only |
| Lunch | Gift boxes + ribbon corner | `#lunch` | corner only |
| Evening walk | Light string across the top, sticker dog in hat and scarf | `#sunset` | sticker hidden < 768 px (it sat on the time label) |
| Celebrate (Diwali → Christmas) | Copy, "Make it snow" burst, garland over the card, Santa hats on the dog and cat in the festive photo, tree + gifts beside the card, star pattern | `#dusk .festive` | hats kept, tree hidden |
| Bedtime / Karma | Warm fairy lights + star over the night scene, Santa hat on the "Goodnight" pet (pinned to its image), holly corner on Karma, line "Christmas is for every paw." (No hat on the night-scene dog: its head is a sprite sheet, so an overlay cannot follow it.) | `#night`, `.night-scene`, `.sleepy`, `#karma` | scaled |
| Footer | Pine garland along the top edge with lights, hanging ornaments, gift boxes, greeting pill "Merry Christmas from the KUDLZ pack" | inside `footer` | ornaments reduced |

## 4. Assets (Phase 2)
All original, hand-built SVG in brand colours, stored in `public/seasonal/christmas/` (inventory: `CHRISTMAS_ASSET_INVENTORY.md`). Animated pieces (light strings, sleigh, tree lights) are inline SVG components. Characters reuse the existing KUDLZ dog and cat; the new pieces are only overlays.

## 5. Affected files
**New:** `src/lib/seasonal.ts`, `src/lib/seasonal.test.mts`, `src/components/seasonal/**`, `public/seasonal/christmas/**`, `CHRISTMAS_*.md`, `docs/christmas/**`.
**Edited (homepage-only components):**
* `src/app/page.tsx`: resolve the season, pass it as a prop.
* `src/components/home/HomeClient.tsx`: SeasonProvider + lazily imported festive layer.
* `src/components/home/HomeOffers.tsx`: seasonal heading.
* `src/components/home/DayChapters.tsx`: Christmas variant of the Celebrate copy/interaction, Karma line.

**Not edited:** `layout.tsx`, `TopNav`, `Footer`, `NativeFooter`, mobile header, cart/checkout, every other route.

## 6. Risks
| Risk | Mitigation |
|---|---|
| Overlays steal clicks | `pointer-events: none` on every layer; tested by clicking header, hero CTAs, cards, coupons and the Karma form |
| CLS from late overlays | All absolute/fixed; copy swaps are server-rendered |
| CSS leaking after client nav | The `<style>` element is part of the festive tree and unmounts with it; `kzx-` prefixed classes; `html[data-kz-season]` removed on unmount (verified) |
| Frame-animated pets (dog-tug/cat-yarn) move, so a hat would detach | No hats on frame sequences; hats only on static or sprite-anchored heads |
| Reactive hero rig turns the head | Hat driven by the rig's own head transform each frame (see §2.3); before the rig loads, the rest pose lines up with the static image. The scarf is driven the same way from the rig's body node, so it moves with hops and leans. Hop timing uses the rig frame's own clock |
| Backend unavailable locally | Decorations are data-independent; live-data regression is listed as **blocked** until staging is reachable |
| Animation cost | CSS transform/opacity only; the single JS loop (hero hat) runs only while the hero is visible and the tab is shown; hosts get `data-paused` offscreen and `html[data-kz-paused]` when the tab is hidden |

## 7. Acceptance criteria
1. On `/` during the window: all decorations in §3 render; header height and every section height are unchanged (±0 px).
2. On every other route: `document.querySelectorAll('[data-kz-festive]').length === 0`, no request to `/seasonal/`, no festive JS/CSS chunk (script list equals baseline).
3. `/` → `/dog` → back: no leftover nodes, `html[data-kz-season]` removed, decorations come back.
4. `NEXT_PUBLIC_SEASONAL_THEME=off` (or outside the dates): the homepage DOM is identical to the original (Diwali copy and marigolds).
5. Reduced motion: no sleigh, no falling snow, no light twinkle; static decorations remain.
6. No horizontal overflow at 320–2560 px; LCP ≤ 2.5 s and CLS ≤ 0.1 locally; build, lint, type-check, unit tests and the h1 check all pass (the h1 check already failed before this work on `/profile/pets/[id]`; see the test report).

Results against these criteria: `CHRISTMAS_TEST_REPORT.md` and `CHRISTMAS_PERFORMANCE_REPORT.md`.

## 8. Route inventory: **Not decorated**
Every route except `/` is **Not decorated**:
`/.well-known/apple-app-site-association, /about-us, /account-settings, /addresses, /api/newsletter, /api/preview, /api/preview/exit, /api/revalidate, /blog, /cart, /cat, /category/[...path], /cats, /change-email, /change-password, /change-phone, /chatbot, /checkout, /consult-now, /contact, /cookie-policy, /delete-account, /disclaimer, /dog, /dogs, /faq, /forgot-password, /grievance-redressal, /health-wellness, /health-wellness/[slug], /kudlz-care, /kudlz-care/[slug], /learn, /learn/[slug], /login, /nutrition-supplements, /offers, /offers/[category], /onboarding, /order/[id], /orders, /our-founders, /petopedia, /petopedia/[slug], /privacy-policy, /privacy-security, /product/[slug], /products, /profile, /profile/pets, /profile/pets/[id], /profile/points, /profile/reminders, /profile/subscriptions, /profile/wallet, /r/[code], /referrals, /register, /reset-password, /return-exchange, /search, /services, /services/[serviceId], /shipping-policy, /shop-by-brand, /shop-by-brand/[slug], /shop-by-need, /shop-by-need/[slug], /support, /terms-and-conditions, /verify-email, /wishlist` (+ `robots.txt`, `sitemap.xml`, not-found).

These routes are not edited, and none of them imports any seasonal module. The only route that does is `app/page.tsx`.
