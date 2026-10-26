import type { MetadataRoute } from "next"

import { REFERRALS_ENABLED } from "@/lib/features"
import { getCategoryTree, getMenuCounts, getProductHandles } from "@/lib/api"
import { getArticles } from "@/lib/articles"
import { SITE_URL } from "@/lib/seo/siteUrl"
import { BREED_PROFILES } from "@/lib/breeds"
import { getLiveBrandPage } from "@/lib/liveBrands"

/**
 * Same validated origin as metadataBase, robots.txt and canonicals, so the
 * sitemap can never advertise a different (or hostless) host.
 */
const BASE_URL = SITE_URL

/*
 * Regenerated hourly. Every fetch below is cacheable on purpose: this route is
 * built statically, and it used to call getProducts()/getCategoryTree() with
 * no-store, which threw DYNAMIC_SERVER_USAGE at build — swallowed by their
 * catch blocks — so the deployed sitemap shipped with no product URLs and no
 * live category URLs at all.
 */
export const revalidate = 3600

/**
 * STATIC ROUTES
 *
 * Only the pages that are actually meant to be indexed: no account/auth/cart
 * screens, no retired routes that only redirect, and no duplicate department
 * pages (/dogs, /cats — see app/dogs/page.tsx for why those redirect to
 * /dog and /cat instead of being listed here).
 */
const STATIC_ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/dog", changeFrequency: "daily", priority: 0.9 },
  { path: "/cat", changeFrequency: "daily", priority: 0.9 },
  { path: "/products", changeFrequency: "daily", priority: 0.9 },
  { path: "/nutrition-supplements", changeFrequency: "weekly", priority: 0.7 },
  { path: "/shop-by-need", changeFrequency: "weekly", priority: 0.7 },
  { path: "/shop-by-brand", changeFrequency: "weekly", priority: 0.7 },
  { path: "/kudlz-care", changeFrequency: "weekly", priority: 0.7 },
  { path: "/offers", changeFrequency: "daily", priority: 0.6 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.5 },
  { path: "/about-us", changeFrequency: "monthly", priority: 0.3 },
  { path: "/our-founders", changeFrequency: "monthly", priority: 0.3 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.3 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.4 },
  { path: "/support", changeFrequency: "monthly", priority: 0.2 },
  // Phase 2 (lib/features.ts): listed again once referrals are switched on.
  ...(REFERRALS_ENABLED ? [{ path: "/referrals", changeFrequency: "monthly" as const, priority: 0.3 }] : []),
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, menu, careArticles] = await Promise.all([
    getProductHandles(),
    getMenuCounts(),
    getArticles().catch(() => []),
  ])

  /* The same channel-scoped, pruned tree the category pages resolve against;
     the raw rows only for a backend that predates the menu route. */
  const liveCategoryHandles = menu?.categories
    ? menu.categories.map((category) => category.handle)
    : (await getCategoryTree()).map((row) => row.handle)

  const now = new Date()

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
      url: `${BASE_URL}/product/${product.handle}`,
      lastModified: product.created_at ? new Date(product.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }))

  const breedEntries: MetadataRoute.Sitemap = BREED_PROFILES.map((breed) => ({
    url: `${BASE_URL}/shop-by-need/${breed.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }))

  // Only brands with products listed — the rest have no page (404).
  const brandEntries: MetadataRoute.Sitemap = (await getLiveBrandPage()).brands.map((brand) => ({
    url: `${BASE_URL}/shop-by-brand/${brand.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }))

  /* The LIVE Medusa category pages — see lib/liveCategoryPages.ts. */
  /* Only the live tree the menu uses: the static lib/taxonomy.ts slugs were a
     second, mostly empty taxonomy (QA BUG-005), and the "dogs"/"cats" roots
     only redirect to /dog and /cat (QA BUG-025). */
  const liveCategoryEntries: MetadataRoute.Sitemap = liveCategoryHandles
    .filter((handle) => handle !== "dogs" && handle !== "cats")
    .map((handle) => ({
    url: `${BASE_URL}/category/${handle}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }))

  const careArticleEntries: MetadataRoute.Sitemap = careArticles.map(
    (article) => ({
      url: `${BASE_URL}/kudlz-care/${article.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    }),
  )

  // /blog lists the same guides; each opens its /kudlz-care/[slug] page above.

  return [
    ...staticEntries,
    ...productEntries,
    ...breedEntries,
    ...brandEntries,
    ...liveCategoryEntries,
    ...careArticleEntries,
  ]
}
