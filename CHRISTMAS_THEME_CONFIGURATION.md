# KUDLZ Christmas 2026: Theme Configuration

The Christmas theme appears on the **homepage (`/`) only**. Everything is configured in one place, `src/lib/seasonal.ts`. Build-time environment variables can override it, and the festive copy can be edited in Strapi.

## 1. Campaign defaults (`CHRISTMAS_2026` in `src/lib/seasonal.ts`)

| Setting | Value | Meaning |
|---|---|---|
| `start` | `2026-12-15T00:00:00+05:30` | First moment the theme shows (India time) |
| `end` | `2027-01-03T00:00:00+05:30` | Exclusive: the theme shows through **2 Jan 2027, 23:59 IST** |
| `intensity` | `full` | `full`, `calm` or `minimal` (see §4) |
| `santa.firstDelayMs` | `9000` | First sleigh flight 9 s after the page loads |
| `santa.intervalMs` | `75000` | Then at most every 75 s |
| `santa.maxPerSession` | `3` | At most 3 flights per browser tab session |
| `device.mobile` | 14 snowflakes, tree on, sleigh at 62% size | Phones (≤ 767 px) |
| `device.desktop` | 26 snowflakes, tree on, sleigh at 100% | Everything wider |

The homepage is ISR with a 60-second revalidation, so the server decides whether the theme is on. It takes effect within about a minute of the start and end times, with no deploy. The client re-checks the date on load, so a tab left open across midnight on 3 Jan switches back on its next load.

## 2. Environment overrides (build time)

`NEXT_PUBLIC_*` values are compiled into the build. Changing one needs a **rebuild and redeploy**.

| Variable | Values | Effect |
|---|---|---|
| `NEXT_PUBLIC_SEASONAL_THEME` | `auto` (default), `on`, `off` | `auto` follows the dates. `on` forces the theme on. `off` is the kill switch: the original homepage, with no festive code downloaded |
| `NEXT_PUBLIC_SEASONAL_START` | ISO date-time, e.g. `2026-12-12T00:00:00+05:30` | Replaces the start |
| `NEXT_PUBLIC_SEASONAL_END` | ISO date-time (exclusive) | Replaces the end |
| `NEXT_PUBLIC_SEASONAL_DISABLE` | comma list of feature names (§3) | Turns those features off |
| `NEXT_PUBLIC_SEASONAL_INTENSITY` | `full`, `calm`, `minimal` | Replaces the intensity |
| `NEXT_PUBLIC_SEASONAL_PREVIEW` | `1` | **Staging only.** Enables `?season=christmas` and `?season=off` on the homepage URL, so reviewers can see either state on any date |

Examples:

```bash
# Staging: allow reviewers to preview before 15 Dec
NEXT_PUBLIC_SEASONAL_PREVIEW=1
# then open https://<staging-host>/?season=christmas

# Quieter version: no Santa flights, no snowfall
NEXT_PUBLIC_SEASONAL_DISABLE=santaSleigh,snowfall

# Emergency: switch everything off
NEXT_PUBLIC_SEASONAL_THEME=off
```

Leave `NEXT_PUBLIC_SEASONAL_PREVIEW` unset in production.

## 3. Feature flags

| Flag | What it controls |
|---|---|
| `headerLights` | Light string under the desktop nav and the phone header; lights on the evening-walk and night scenes |
| `logoHat` | Santa hat on the KUDLZ logo |
| `santaSleigh` | Occasional Santa sleigh flight across the top of the page |
| `tree` | Decorated trees (hero, Celebrate card) |
| `giftBoxes` | Gift boxes and candy canes (hero, pet cards, offers, lunch, footer) |
| `streamers` | Holly swags in the header, garlands, pet-card corner ribbons |
| `snowfall` | Gentle CSS snowfall and the "Make it snow" burst |
| `petAccessories` | Santa hats and scarves on the pets (hero, Celebrate photo, Goodnight card, sunset sticker) |
| `seasonalContent` | Christmas copy: greeting chip, "Unwrap Christmas Happiness.", the Celebrate card, the Karma line, the footer greeting |
| `offersDecor` | Gift-wrap ribbons, bow, gift stack and bell on the offers panel; gift-lid tickets |
| `journeyDecor` | Breakfast holly, lunch gifts, sunset sticker, night lights and star, Karma holly |
| `footerDecor` | Footer garland, ornaments, gifts and greeting |

If `seasonalContent` is off, the Celebrate card keeps its original Diwali copy and its "Throw marigolds" button.

## 4. Intensity

| Level | Snow density | Santa sleigh | Light twinkle |
|---|---|---|---|
| `full` | 100% | yes | yes |
| `calm` | 50% | yes | yes |
| `minimal` | none | no | no (lights stay on, still) |

Visitors who set *reduce motion* in their device settings always get a still version: no Santa, no falling snow, no twinkle, no swinging, static accessories.

## 5. Editable copy (Strapi `useHomeCopy` keys)

Every festive string has a fallback in code and can be overridden from Strapi's homepage copy. No code change is needed.

| Key | Default |
|---|---|
| `christmas.offers-title` | Unwrap Christmas Happiness. |
| `christmas.dusk-title` | Santa Paws is coming to town! |
| `christmas.dusk-copy` | Festive outfits for the photos, plus treats for the four-legged guests. |
| `christmas.make-it-snow` | Make it snow |
| `christmas.karma-line` | Christmas is for every paw. |
| `christmas.footer-greeting` | Merry Christmas from the KUDLZ pack |
| `christmas.greeting` / `christmas.greeting-named` | Santa Paws is coming to town! / Merry Christmas, {name}! |
| `christmas.pet-ribbon` | Santa Paws (pet-card corner ribbon) |

The Celebrate card's product link prefers a Christmas or winter product from the live catalogue (matching names such as christmas, xmas, santa, snow, winter, sweater, hoodie, scarf). If there isn't one, it falls back to the original festive-wear match. No products, prices or discounts are created or changed.

## 6. Medusa admin: evaluated, not used

Medusa holds commerce data. Storing theme settings there would need a custom module, an API route and an admin widget in the backend repository, which is not in this workspace. That is out of proportion for a date window and 12 on/off switches. Strapi already lets marketing edit the copy (§5). The schedule and switches stay as reviewed code and environment settings, which makes them predictable and easy to roll back.

## 7. Next year

Copy `CHRISTMAS_2026` to a new campaign with new dates, point `resolveSeason` at it, and run `node --test src/lib/*.test.mts`. Nothing else is date-specific.
