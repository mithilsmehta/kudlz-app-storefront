/**
 * All Products — filterable/sortable listing over the live Medusa catalog.
 *
 * Rendered on the server: the catalogue comes from getCatalogue (held in this
 * server process and refreshed every minute), lib/productListing.ts works out
 * the page the URL asks for, and the browser receives that page of products
 * and the filter counts, never the whole catalogue. Filter/sort/view/page all
 * live in the URL, so results are shareable and survive back/reload; changing
 * one is a navigation that renders the new page here (ProductsListing).
 */

import { redirect } from "next/navigation"

import { getCatalogue, getCategories, getCategoryTree, type Product } from "@/lib/api"
import {
  buildListing,
  buildListingQueryString,
  parseListingQuery,
  resolveMedusaCategory,
} from "@/lib/productListing"
import ProductsListing from "./ProductsListing"

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first) params.set(key, first)
  }

  const [catalogue, departments, categoryRows] = await Promise.all([
    getCatalogue().catch((e): Product[] => {
      console.log("Error loading products:", e)
      return []
    }),
    getCategories(),
    getCategoryTree(),
  ])

  const parsed = parseListingQuery(params)
  // Not judged against a catalogue that failed to load: that would drop a good `?category=`.
  const query = catalogue.length ? resolveMedusaCategory(parsed, catalogue, departments) : parsed
  if (query !== parsed) {
    const qs = buildListingQueryString(query)
    redirect(qs ? `/products?${qs}` : "/products")
  }

  return <ProductsListing listing={buildListing(query, catalogue, categoryRows)} />
}
