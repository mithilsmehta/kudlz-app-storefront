# KUDLZ Christmas 2026: Deployment Guide

> **Production deployment needs approval.** Deploy to staging first and get sign-off from the client or an authorised stakeholder. Only then deploy to production. No deployment has been made yet: nothing is committed, pushed, or deployed to staging or production.

## 1. What ships

| Type | Paths |
|---|---|
| New | `src/lib/seasonal.ts`, `src/lib/seasonal.test.mts`, `src/components/seasonal/**`, `public/seasonal/christmas/*.svg`, `CHRISTMAS_*.md`, `docs/christmas/**` |
| Edited (homepage only) | `src/app/page.tsx`, `src/components/home/HomeClient.tsx`, `src/components/home/HomeOffers.tsx`, `src/components/home/DayChapters.tsx` |

No dependency, migration, backend or CMS schema changes. The shared header, footer and layout files are untouched.

`docs/christmas/screenshots` is about 14 MB of evidence screenshots. Keep it out of the deploy artefact if your pipeline copies the whole repo, or move it to the ticket or drive instead.

## 2. Pre-deploy checklist

```bash
npm ci
node --test src/lib/*.test.mts      # 8/8 pass
npx tsc --noEmit                    # clean
npm run lint                        # 87 warnings, same as before this work; 0 errors
NEXT_PUBLIC_BASE_URL=<site url> npm run build
```

* `npm run check:h1` fails on `/profile/pets/[id]` (2 h1s). It **already failed before this work**, and the failure is identical. Fix it separately or waive it for this release.
* Do not set `NEXT_PUBLIC_SEASONAL_PREVIEW` in production.

## 3. Staging

1. Deploy the branch to staging with `NEXT_PUBLIC_SEASONAL_PREVIEW=1`. This lets reviewers use `/?season=christmas` before 15 Dec and `/?season=off` to compare against the original.
2. On staging, check the things that couldn't be verified locally because the Medusa and Strapi backends were unreachable:
   * The homepage loads real products, offers and coupons, and the Celebrate card's "Shop festive wear" link points to a real product or collection.
   * Copy a coupon, add to cart, wishlist, checkout, log in and log out, submit the Karma form. All should behave exactly as before.
   * Edit a `christmas.*` copy key in Strapi and see it on the homepage.
3. Visit other routes (`/dog`, `/products`, a product page, `/cart`, `/checkout`, `/offers`, `/profile`). They must look and behave exactly as before. In DevTools, `document.querySelectorAll('[data-kz-festive]').length` must be `0`, and the network panel must show no `/seasonal/` request.
4. Check on a real iPhone (Safari) and a mid-range Android (Chrome). Test with *reduce motion* both on and off.
5. Record approval (who, when) in `CHRISTMAS_PROGRESS.md`.

## 4. Production (after approval)

1. Deploy the approved commit with **no** seasonal variables set (`auto` mode). The theme turns itself on at 00:00 IST on 15 Dec 2026 and off after 23:59 IST on 2 Jan 2027.
2. Within a minute of go-live, open `/` in a private window and check the decorations. Then open any other route and check that there are none.
3. Watch for a day: client errors (look for "Festive decorations unavailable"), Core Web Vitals on `/` (LCP, INP, CLS), and conversion from the homepage.

If the release reaches production after 15 Dec, the theme is on as soon as the deploy goes live, which is expected.

## 5. After the season

Nothing is needed: after 2 Jan the homepage renders its original markup and downloads no festive code. Leave the code in for next year, or remove it with the rollback guide.
