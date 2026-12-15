# KUDLZ Christmas 2026: Progress

Status as of 15 Dec 2026. Scope: homepage (`/`) only.

**Overall:** the build is complete and verified locally. It **has not been deployed**. Live-data checks, the staging deployment, stakeholder approval and the production release are still open (see "Open items").

## Phases

| # | Phase | Status | Notes |
|---|---|---|---|
| 1 | Audit, baseline, plan | Done | `CHRISTMAS_IMPLEMENTATION_PLAN.md`; baseline screenshots and metrics in `docs/christmas/screenshots/baseline/` |
| 2 | Assets | Done | 16 original SVGs + inline tree and sleigh; `CHRISTMAS_ASSET_INVENTORY.md` |
| 3 | Theme architecture | Done | `src/lib/seasonal.ts`, `SeasonContext`, lazily loaded festive layer, kill switch |
| 4 | Header decorations | Done | Lights, holly swags, logo hat; header height unchanged (110 px). Hanging ornaments removed after review (they hung onto the hero pet's hat) |
| 5 | Homepage sections | Done | Hero (tree, gifts, greeting, snow, hat that follows the pet's head, scarf), Santa sleigh, Shop by pet, Offers ("Unwrap Christmas Happiness."), daily journey, Celebrate ("Make it snow"), night and Karma ("Christmas is for every paw."), footer |
| 6 | Isolation of other routes | Done | 0 festive nodes, requests and CSS on other routes; +18 B runtime map only |
| 7 | Animation engineering | Done | CSS compositor animations; pause offscreen and in hidden tabs; reduced-motion still version; Santa flights capped |
| 8 | Responsive | Done | 10 widths, 320–2560 px; overlap audit with fixes |
| 9 | Performance and accessibility | Done (lab) | `CHRISTMAS_PERFORMANCE_REPORT.md`; field data after launch |
| 10 | Configuration | Done | Dates in IST, 12 feature flags, intensity, env overrides, Strapi copy keys; Medusa admin evaluated and not used |
| 11 | Regression, lint, types, build | Done | Tests 8/8, tsc clean, lint unchanged, build passes. The h1 check failure predates this work |
| 12 | Staging preview | **Not started (blocked)** | Needs staging access/credentials. Production needs stakeholder approval |

## Changes made in review

* **Hero Santa hat on the dog and cat:** it didn't sit properly on the head. Rebuilt so it follows the head's live position, tilt and hop from the pet's animation rig. Checked on both pets, at rest and turning, at 1440, 1024 and 390 px.
* Removed the hanging header ornaments that cluttered the hat.
* **Second review round (hats, scarf, night cards):**
  * Redrew `santa-hat.svg` as a slouchy hat with a drooping tip. It is shorter, so the hero hat no longer slides under the sticky header. The hero hat shrinks to no less than 72% if it would reach the header.
  * Every other hat is now pinned to the pet's head in its picture, taking the image's crop into account:
    * the two pets drawn inside the logo (moved off the "K", where the announcement bar clipped it);
    * the celebrate photo;
    * the Goodnight pet;
    * the 6:15 pm sunset sticker.

    Pinned hats wait for their picture to load.
  * Hero hop: fixed the hat's hop timing, which read the rig frame's clock against the page's. The hero scarf now follows the rig's body (hop and lean) instead of a fixed CSS position, and is narrower so it wraps the neck.
  * Redrew `scarf.svg` as a chunky scarf that wraps round the neck (shaded ends, knot, two fringed tails) and sized it to sit snugly on each pet's neck (then reduced again after review: about 75% of the first fit). It no longer lies across the dog's ears or the cat's chin.
  * The "KUDLZ Care" and "Rewards & Wallet" cards beside Goodnight now have a hanging snowflake or star and a small gift scene on a warm glow.
* Fixed overlaps found by an automated text and control overlap audit (greeting vs "Save", offers ribbons and bow vs heading, gift stack vs pet card, card gifts vs links, sunset sticker and small-phone corners vs labels). Details: `CHRISTMAS_TEST_REPORT.md` §6.

## Open items

| Item | Owner | Blocker |
|---|---|---|
| Deploy to staging with `NEXT_PUBLIC_SEASONAL_PREVIEW=1` | Dev/ops | Staging access not available here |
| Check live data with decorations: products, coupons, cart, checkout, login, wishlist, Karma submit | QA | Needs the Medusa/Strapi backends (offline locally) |
| Real-device and screen-reader check (iOS Safari, Android Chrome, VoiceOver, TalkBack) | QA | Needs staging |
| Stakeholder approval of the staging build | Client | — |
| Production deployment | Dev/ops | **Waits for approval** |
| `/profile/pets/[id]` has two h1s (`check:h1`) | Dev | Already failing before this work; separate fix |
| Christmas prototype and backend repository referenced in the brief | — | Not in this workspace; the design follows the brief and the brand tokens instead |

## Approval record

| Stage | Approved by | Date | Notes |
|---|---|---|---|
| Staging review | — | — | Pending |
| Production release | — | — | Pending |
