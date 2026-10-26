import { unstable_rethrow } from "next/navigation"
import { cache } from "react"

import { getCatalogue, type Product } from "@/lib/api"
import type { Brand } from "@/lib/brands"
import { brandMatcher, brandSlug, brandStats, groupByBrand, type BrandStats } from "@/lib/brandStats"
import { getBrand } from "@/lib/productFacets"
import { getShopByBrandPage, type StrapiBrandPage } from "@/lib/strapi"

export type LiveBrandPage = Omit<StrapiBrandPage, "brands"> & {
  /** Only brands with at least one product listed, most products first. */
  brands: Brand[]
  stats: Record<string, BrandStats>
  /**
   * Each brand's products, for the banner's packshots and the listing. Null
   * when the catalogue could not be loaded — the brand page then fetches its
   * listing in the browser instead.
   */
  productsBySlug: Record<string, Product[]> | null
  /** Distinct products across every shown brand. */
  productCount: number
}

/**
 * The Shop by Brand list as the catalogue has it right now.
 *
 * A brand shows only while Medusa lists at least one product for it — add its
 * first product and it appears, remove its last and it goes, with no edit
 * here. Brands the catalogue names (`metadata.brand`) but lib/brands.ts does
 * not know are added too, so a newly imported brand is never silently missing;
 * those have no supplied logo and render a generated wordmark until one is
 * added to the registry.
 *
 * If Medusa cannot be reached, every registry brand is shown instead, as
 * before the list went live: an outage must not 404 every brand page or empty
 * the sitemap while crawlers are reading it.
 *
 * Shared by the index, the brand page and its "other brands" strip so all
 * three always agree on which brands exist. Server-side only: it pulls the
 * whole catalogue. Wrapped in cache() so generateMetadata and the page share
 * one computation per request.
 */
export const getLiveBrandPage = cache(async (): Promise<LiveBrandPage> => {
  const [page, products] = await Promise.all([
    getShopByBrandPage(),
    getCatalogue().catch((e) => {
      // Next signals "render this route dynamically" by throwing from the
      // fetch; swallowing that baked the fallback list in as a static page.
      unstable_rethrow(e)
      console.log("Shop by Brand: catalogue unavailable, showing every registry brand:", e)
      return null
    }),
  ])

  const known = page.brands

  if (!products) {
    const stats = brandStats(known, {})
    return { ...page, brands: known, stats, productsBySlug: null, productCount: 0 }
  }

  const matchKnown = brandMatcher(known)
  const extras = new Map<string, Brand>()
  for (const product of products) {
    const name = getBrand(product)
    if (!name || matchKnown(product)) continue
    const slug = brandSlug(name)
    if (!slug || extras.has(slug) || known.some((b) => b.slug === slug)) continue
    extras.set(slug, {
      slug,
      name,
      pets: [],
      categories: [],
      tagline: "",
      description: "",
      specialty: "",
    })
  }

  const all = [...known, ...extras.values()]
  const bySlug = groupByBrand(all, products)
  const stats = brandStats(all, bySlug)
  const brands = all
    .filter((b) => stats[b.slug].count > 0)
    .sort((a, b) => stats[b.slug].count - stats[a.slug].count || a.name.localeCompare(b.name))
    // Pets and categories from the live range, so filters and chips are true.
    .map((b) => ({ ...b, pets: stats[b.slug].pets, categories: stats[b.slug].categories }))

  const productsBySlug: Record<string, Product[]> = {}
  for (const brand of brands) productsBySlug[brand.slug] = bySlug[brand.slug]

  // Each product belongs to one brand at most, so the counts add up.
  const productCount = brands.reduce((sum, b) => sum + stats[b.slug].count, 0)

  return { ...page, brands, stats, productsBySlug, productCount }
})
