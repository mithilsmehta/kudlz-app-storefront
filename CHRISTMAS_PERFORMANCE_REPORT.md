# KUDLZ Christmas 2026: Performance Report

Measured on local production builds, headless Chrome, median of 3 runs.
* **Mobile:** 390×844 at DPR 2, CPU slowed 4×, 1.6 Mbps down, 150 ms latency.
* **Desktop:** 1440×900, unthrottled.
* Backends were offline (fallback content), so absolute numbers will differ on staging. The comparison between builds is the useful part.

## 1. Bundle impact

| What | Before | After |
|---|---|---|
| Shared JS on every route | 102 kB | 102 kB (other shared chunks 2.13 → 2.15 kB: +18–20 B chunk-name map) |
| CSS on every route | — | identical (byte-for-byte; Tailwind output unchanged) |
| `/` first-load JS | 287 kB | 288 kB (season provider + lazy-loader stub) |
| Festive chunk, loaded **only** on `/` during the campaign, after hydration | — | 47.9 KB raw / **14.1 KB gzip** (code, styles and inline sleigh/tree art) |
| Festive SVGs (16 files, `/` only, cached) | — | 13.5 KB raw / 6.5 KB gzip |

The festive chunk is requested after the page has hydrated. It isn't render-blocking and doesn't delay LCP.

## 2. Homepage Core Web Vitals (lab)

| Build | Profile | LCP | CLS | TBT | INP (tap) |
|---|---|---|---|---|---|
| Theme off (original homepage) | Mobile | 2672 ms | 0.046 | 2017 ms | 536 ms |
| Christmas on (final) | Mobile | 2176 ms | 0.048 | 890 ms | 104 ms |
| Theme off (original homepage) | Desktop | 248 ms | 0.070 | 116 ms | 120 ms |
| Christmas on (final) | Desktop | 252 ms | 0.070 | 104 ms | 112 ms |

* **No measurable regression.** On desktop the differences are within noise. On mobile the theme-off run happened to be slower: throttled lab runs vary a lot, so read the mobile rows as "no worse", not as an improvement.
* **CLS:** +0.001–0.002. Decorations are absolutely positioned, and the copy swaps are in the server HTML. A trace shows the homepage's main shift comes from the existing loading overlay (`.ld-inner`, about 0.042), which is unchanged by this work.
* **Targets:** desktop is well inside LCP ≤ 2.5 s / INP ≤ 200 ms / CLS ≤ 0.1. Mobile LCP and CLS are within target under this heavy throttle. Mobile TBT is high **with or without** the theme: that is the existing homepage, and it is outside the scope of this work.

Unthrottled spot checks, before vs after: home LCP 304 → 340 ms at 1440 and 192 → 204 ms at 390; CLS unchanged at 1440 (0.0696), 0.0445 → 0.0465 at 390. `/cart` (not decorated): mobile throttled LCP 1544 ms, unchanged.

## 3. Runtime cost and safeguards

* **Animations are compositor-only** (transform/opacity) and CSS-driven: lights, snow, swinging, sleigh. Snowfall is CSS-only, with 14 flakes on phones and 26 on desktop. Each flake is one element moving on the GPU.
* **One JavaScript loop:** the hero Santa hat reads the pet rig's head position each frame. It does a few matrix multiplications and sets one transform. It runs only while the hero is on screen and the tab is visible, and stops otherwise.
* **Pausing:**
  * Decorations scrolled off screen get `data-paused`, which pauses their CSS animations.
  * When the tab is hidden, `html[data-kz-paused]` pauses everything.
  * The Santa flight never starts in a hidden tab.
* **Santa flight cap:** first flight after 9 s, then at most every 75 s, at most 3 per tab session. Never shown with reduced motion.
* **DOM watcher:** one `MutationObserver` re-anchors decorations when the homepage re-renders. It ignores its own nodes and batches to one update per animation frame.
* **No layout work on scroll:** nothing listens to scroll events.

## 4. Other routes

There is no festive code, CSS, image request or DOM on any other route. Measured CLS and LCP were unchanged on every route sampled (see `CHRISTMAS_TEST_REPORT.md` §3).

## 5. To re-measure on staging

Run Lighthouse (mobile) on `/` and `/?season=off` (with `NEXT_PUBLIC_SEASONAL_PREVIEW=1`) three times each and compare medians. After launch, watch field Core Web Vitals for `/`.
