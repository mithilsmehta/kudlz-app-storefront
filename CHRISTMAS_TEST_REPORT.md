# KUDLZ Christmas 2026: Test Report

Date: 15 Dec 2026 (theme active by date). Environment: local production build (`next build` + `next start`), headless Chrome through Puppeteer, macOS. Screenshots are in `docs/christmas/screenshots/`.

**Limitation that affects several checks:** the Medusa (`:9000`) and Strapi (`:1337`) backends weren't reachable in this workspace (Docker stopped). Pages rendered with their built-in fallbacks, and the `500` errors in the console come from the `/api/medusa` proxy, as they did before this work. Anything that needs live data is marked **Blocked**. It must be checked on staging (see `CHRISTMAS_DEPLOYMENT_GUIDE.md` §3).

## 1. Summary

| Area | Result |
|---|---|
| Unit tests (`node --test src/lib/*.test.mts`) | **Pass**, 8/8 (7 existing + 1 new seasonal suite) |
| Type check (`tsc --noEmit`) | **Pass** |
| Lint | **Pass**, 0 errors; 87 warnings before and after (no new warnings) |
| Production build | **Pass**; shared JS 102 kB (unchanged); `/` first load 287 → 288 kB |
| `npm run check:h1` | **Fails, already failing before this work**: `/profile/pets/[id]` has 2 h1s, same as the baseline. Not caused by this change |
| Homepage-only isolation | **Pass** (§3) |
| Client-side navigation clean-up | **Pass** (§4) |
| Responsive, 10 widths | **Pass** (§5) |
| Overlap with text and controls | **Pass** after fixes (§6) |
| Reduced motion | **Pass** |
| Theme off / kill switch | **Pass** (§7) |
| Live-data flows (products, coupons, cart, checkout, auth, Karma submit) | **Blocked**: no backend locally |
| Real devices (iOS Safari, Android Chrome) | **Not done**: needs staging |

## 2. Automated browser checks (`verify`): 55 pass, 1 expected failure

Covers decorations mounting on `/`, header nav links intact, header height unchanged (110 px), no page errors, client navigation home → `/dog`, `/offers`, `/cart`, `/checkout` and back, overlays not covering controls at 1440 and 390 px, reduced motion, the Santa flight cap and `pointer-events: none`.

The one failure is a test expectation, not a defect: `/checkout` with an empty cart redirects to `/cart` (`src/app/checkout/page.tsx:196`), so the check landed on `/cart`. There were 0 festive nodes there, which is correct.

## 3. Isolation: every other route is unchanged

Compared with the baseline build before this work, at 1440 and 390 px, on `/dog`, `/cat`, `/products`, `/product/sample`, `/offers`, `/cart`, `/checkout`, `/shop-by-brand` and `/faq`:

| Check | Result |
|---|---|
| Festive DOM nodes (`[data-kz-festive]`) | 0 on every route |
| Requests to `/seasonal/` or the festive chunk | 0 |
| CSS bytes | identical (Δ 0) |
| Scripts | identical except the webpack runtime file, which differs by **+18 B**: the new lazy chunk's name in its chunk map |
| `/faq`, `/product/sample` | +1,650 B: these pages prefetch the homepage's own page chunk through their "Home" links, as they did at baseline. The festive chunk itself is never loaded there |
| Horizontal overflow | none |
| CLS | unchanged |
| Pixel diff of screenshots | 0–0.34%, except `/cart` at 1440 (1.8%), which is the page's own floating-dot and fade-in animations caught at different moments |

All other routes are listed as **Not decorated** in `CHRISTMAS_IMPLEMENTATION_PLAN.md` §8. None of them imports a seasonal module.

## 4. Client-side navigation

From `/` via the header to `/dog`, `/offers` and `/cart` and back: no leftover festive nodes, `<style>` element, running animations or `html[data-kz-season]`. The decorations come back when returning to `/`, with no duplicates. Header height was 110 px on all routes.

## 5. Responsive (320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560 px)

At every width: horizontal overflow 0, all 23 festive hosts mounted, nothing outside the viewport. Screenshots: `docs/christmas/screenshots/responsive/home_{width}_{hero,celebrate,footer}.jpg`; section views at 1440 and 390 are in `docs/christmas/screenshots/sections/`.

## 6. Overlap audit and fixes made

A checker compared each decoration against every rendered text line and control, at all 10 widths. These real problems were found and fixed:

| Problem | Fix |
|---|---|
| Hero greeting chip covered the "Save" button at 901–1239 px | Hidden in that range; at other widths it sits clear of the form |
| Offers ribbon ran through "Unwrap Christmas Happiness" and the copy | Ribbons moved into the panel padding (right edge ≤ 1100 px) |
| Offers bow on the heading at ≤ 1100 px | Smaller, moved to the top-right corner |
| Gift stack overlapped the "For cats" card above the offers panel | Resized to fit the gap |
| Ticket gift icon covered card titles on phones | Moved to the free bottom-right corner below 768 px |
| Pet-card gifts covered "Explore dogs/cats" at 768–1023 px | Hidden in that range |
| Sunset sticker covered the "Evening walk" label on phones | Hidden below 768 px |
| Breakfast holly and lunch gifts touched the time label below 375 px | Hidden below 375 px |
| Header hanging ornaments (bone, star, fish) dangled onto the hero pet's hat | Removed |
| **Hero Santa hat didn't sit on the head** (reported in review): it sat low over the dog's eye, went under the header, and floated when the pet turned its head | The hat now reads the head's live position, angle and hop from the pet's animation rig every frame, so it stays on the crown as the head moves. Checked for dog and cat, at rest and looking left and right, at 1440, 1024 and 390 px: `docs/christmas/screenshots/sections/hero-hat-follows-head_*.jpg` |

Remaining accepted overlaps:
- Decorations drawn on purpose on their own element (hat on the logo, ribbon on a pet card).
- Bulbs touching the line box (not the glyphs) of nearby text by a few pixels.
- The header swag meeting the top of the page's own scroll rail.

## 7. Theme off

Theme-off production build (`NEXT_PUBLIC_SEASONAL_THEME=off`):
- The server HTML contains the original copy ("Throw marigolds", "Diwali kurtas").
- 0 festive nodes.
- Homepage CSS identical to the baseline.
- Page heights identical (11130 / 15999 px).

With `NEXT_PUBLIC_SEASONAL_PREVIEW=1`, `/?season=christmas` shows the full theme on the same build.

## 8. Accessibility

* Decorations are `aria-hidden` and `pointer-events: none`. The exceptions are the readable greetings and the two intentional interactions ("Make it snow" is a real `<button>`; the ticket gift lid reacts to keyboard focus as well as hover).
* Reduced motion: no Santa flight, no falling snow, 0 running festive animations; static decorations remain.
* The page's headings are unchanged; the festive copy replaces text inside existing elements.
* Colour: the festive copy uses the existing brand text styles.

## 9. Not verified (needs staging)

- Real product, offer and coupon data in the decorated sections.
- Add to cart, wishlist, checkout, login, and the Karma form submit, with decorations present.
- Strapi overrides of the `christmas.*` copy keys.
- Real devices (iOS Safari, Android Chrome), and screen readers (VoiceOver, TalkBack).
