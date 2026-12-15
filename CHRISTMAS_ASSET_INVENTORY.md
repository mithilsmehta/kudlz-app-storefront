# KUDLZ Christmas 2026: Asset Inventory

All artwork is original. It was drawn by hand as SVG for this project in the KUDLZ palette: navy `#00025A`, orange `#FF7B00`, cream `#FFFDF8`, with festive red and green only as accents. No emojis, stock art or third-party characters are used. The KUDLZ dog and cat are the existing brand characters: festive pieces are layered on top of them, and the original images and animation rigs are never modified.

## 1. Static SVGs: `public/seasonal/christmas/`

Requested only by the homepage, and only while the theme is on. 16 files, about 13.5 KB raw / 6.5 KB gzipped in total.

| File | Bytes (raw / gzip) | Used for |
|---|---|---|
| `santa-hat.svg` | 1066 / 465 | Slouchy hat (150x100, brim centre at 45.3% / 84%). Hats on: the logo cat and dog, hero dog and cat (follows the head), Celebrate photo, Goodnight pet, sunset sticker |
| `scarf.svg` | 8828 / 1850 | Chunky knitted scarf wrapped round the neck (band shaded at both ends, knot, two fringed tails; 200x160, neckband front centre at 50% / 37.5%). Hero pet scarf (follows the rig body), sunset sticker |
| `gift-paw.svg` | 1008 / 428 | Navy paw-print gift: hero, pet cards, lunch, footer |
| `gift-paw-orange.svg` | 874 / 398 | Orange paw-print gift |
| `gift-stack.svg` | 1607 / 637 | Gift stack above the offers panel and beside the Celebrate card |
| `candy-cane.svg` | 448 / 252 | Hero and pet cards |
| `bell.svg` | 904 / 422 | Offers bell |
| `ribbon-bow.svg` | 690 / 381 | Offers bow, lunch bow |
| `holly-corner.svg` | 1859 / 778 | Header swags, Breakfast and Karma corners |
| `garland-tile.svg` | 1053 / 521 | Repeating garland: Celebrate card, footer |
| `ornament-bone.svg` | 699 / 344 | Pet-card and footer ornaments |
| `ornament-fish.svg` | 724 / 389 | Pet-card and footer ornaments |
| `ornament-bauble.svg` | 709 / 369 | Footer ornament |
| `star.svg` | 307 / 236 | Night star, greeting chip, tap bursts |
| `snowflake.svg` | 424 / 244 | Snowfall on dark/orange surfaces |
| `snowflake-sky.svg` | 424 / 249 | Snowfall on light surfaces, pet-card flakes, bursts |

## 2. Code-drawn artwork (inline SVG / CSS)

| Piece | Where | Notes |
|---|---|---|
| Christmas tree with twinkling lights and star | `christmas/art.tsx` → `ChristmasTree` | Hero and Celebrate card |
| Santa sleigh with two reindeer (galloping legs, glowing nose) and a sleigh of gifts, bone and yarn | `christmas/art.tsx` → `SantaSleigh` | Occasional flight; never shown with reduced motion |
| Fairy-light strings | `christmas/effects.tsx` → `LightString` | Bulb count adapts to width |
| Snowfall | `christmas/effects.tsx` → `Snowfall` | CSS only, deterministic positions |
| Tap / "Make it snow" bursts | `christmas/effects.tsx` → `Burst` | Short-lived particles |
| Gift with lifting lid on offer tickets | `ChristmasHome.tsx` → `GiftLid` | Lid lifts on hover and keyboard focus |
| Candy stripe, wrap ribbons, star pattern, warm glow | `christmas/styles.ts` | Gradients |

## 3. Existing brand assets reused (unchanged)

| Asset | Festive use |
|---|---|
| Hero dog and cat rigs (`public/profile-design/pets/dog-reactive.html`, `cat-reactive.html`) | Santa hat that follows the head; scarf |
| `public/images/pets/dog-sit.webp` | Sunset sticker (hat + scarf) |
| Celebrate photo (dog and cat pair) | Hats on both pets |
| "Goodnight" pet images (`dog-curled`, `cat-sit`) | Hat, fitted to the default artwork only |
| KUDLZ logo | Santa hat on the "K" |

If marketing replaces any of these images in Strapi, the hats on the Goodnight pet and the logo are only fitted to the default artwork. On other artwork they hide rather than float in the wrong place.

## 4. Licensing

Every new asset was created for KUDLZ in this project and carries no third-party licence. No fonts were added; the site's existing fonts are used.
