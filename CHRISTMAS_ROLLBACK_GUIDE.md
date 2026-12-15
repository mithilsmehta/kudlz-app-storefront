# KUDLZ Christmas 2026: Rollback Guide

Three levels, from quickest to most complete. Each is safe to do at any time. None touches data, orders, prices or discounts.

## Level 1: switch features off (rebuild, no code change)

To remove only the part that's causing trouble, set this in the hosting environment and redeploy:

```bash
NEXT_PUBLIC_SEASONAL_DISABLE=santaSleigh,snowfall      # any of the 12 flags in CHRISTMAS_THEME_CONFIGURATION.md
NEXT_PUBLIC_SEASONAL_INTENSITY=minimal                 # or tone everything down
```

## Level 2: kill switch (rebuild, no code change)

```bash
NEXT_PUBLIC_SEASONAL_THEME=off
```

Redeploy. The homepage renders its original markup: Diwali copy, "Throw marigolds", the original offers heading. No festive JavaScript, styles or images are downloaded. This was tested with a theme-off production build: the homepage CSS was identical to the original, page heights matched (11130 px desktop / 15999 px mobile), and there were 0 festive nodes.

Because `/` is ISR (60 s), pages served from cache refresh within about a minute of the new deployment.

## Level 3: remove the code

1. Revert the four edited files to the previous release:
   ```bash
   git checkout <previous-release> -- src/app/page.tsx src/components/home/HomeClient.tsx \
     src/components/home/HomeOffers.tsx src/components/home/DayChapters.tsx
   ```
2. Delete the new files:
   ```bash
   git rm -r src/components/seasonal src/lib/seasonal.ts src/lib/seasonal.test.mts public/seasonal
   ```
3. Run `npx tsc --noEmit`, `npm run build`, and deploy.

Or revert the whole Christmas commit with `git revert <commit>`.

## How to confirm a rollback worked

* `/` shows "Throw marigolds" in the Celebrate card and the original offers heading.
* In DevTools on `/`: `document.querySelectorAll('[data-kz-festive]').length === 0` and `document.documentElement.dataset.kzSeason` is `undefined`.
* The network panel shows no `/seasonal/` requests.

## What doesn't need rolling back

* Nothing outside the homepage was changed. Other routes keep the same scripts and styles; the only difference is an 18–20 byte entry in the webpack runtime's chunk-name map, which is harmless.
* No database, Medusa, Strapi schema, product, price, coupon or campaign data was created or changed. The `christmas.*` copy keys in Strapi only exist if someone adds them, and they are ignored when the theme is off.
* Browser storage: the theme writes only `sessionStorage.kudlz_santa_flights`, a per-tab counter that expires with the tab. It reads `localStorage.kudlz_home_pet_name`, which the homepage already uses.
