/**
 * Turns a search response into the rows the suggestion dropdown shows.
 *
 * WHERE EACH ROW COMES FROM, AND WHY THEY DIFFER:
 *
 *   PRODUCTS come from the `q` search response — Medusa matching title,
 *   description and SKU server-side.
 *
 *   BRANDS AND CATEGORIES come from the catalogue's own facet vocabulary
 *   (getCatalogVocabulary), NOT from those results. `q` does not search
 *   metadata, so a brand whose name is absent from its products' titles is
 *   invisible to it — the house brand has 40 products and `q=KUDLZ` returns
 *   none. Deriving the brand row from the search response would therefore hide
 *   exactly the brand with the most stock behind it.
 *
 * Neither source is lib/taxonomy.ts, which is a curated directory far larger
 * than the catalogue — its own header notes most entries will show (0)
 * products, and suggesting a brand nothing is stocked under sends the shopper
 * to an empty listing.
 *
 * Nothing here fetches. It is a pure transform, so it can run on every
 * keystroke without costing a request.
 */

import type { CatalogVocabulary, Product } from "@/lib/api"
import { getBrand, getCheapestPrice } from "@/lib/productFacets"
import { CATEGORY_OPTIONS } from "@/components/products/filterTypes"

/** A product the shopper can open directly. */
export interface ProductSuggestion {
  kind: "product"
  id: string
  /** Route target — the product's handle, falling back to its id. */
  href: string
  title: string
  brand: string | null
  thumbnail?: string
  price: number | null
}

/** A brand or category, which opens the filtered listing rather than one item. */
export interface FacetSuggestion {
  kind: "brand" | "category"
  id: string
  href: string
  label: string
  /** Products in the catalogue behind it — never zero, by construction. */
  count: number
}

export type Suggestion = ProductSuggestion | FacetSuggestion

export interface SuggestionGroups {
  products: ProductSuggestion[]
  facets: FacetSuggestion[]
  /** Every row in render order, which is what keyboard navigation walks. */
  flat: Suggestion[]
}

/** How many of each kind the dropdown shows before deferring to "View all". */
const MAX_PRODUCTS = 6
const MAX_FACETS = 4

const norm = (value: string) => value.trim().toLowerCase()

export const buildSuggestions = (
  products: Product[],
  query: string,
  vocabulary: CatalogVocabulary = { brands: [], categories: [] }
): SuggestionGroups => {
  const needle = norm(query)

  const productRows: ProductSuggestion[] = products
    .slice(0, MAX_PRODUCTS)
    .map((product) => ({
      kind: "product" as const,
      id: product.id,
      href: `/product/${product.handle || product.id}`,
      title: product.title,
      brand: getBrand(product),
      thumbnail: product.thumbnail,
      price: getCheapestPrice(product),
    }))

  /*
   * Brands, straight from the catalogue vocabulary, so the count is the real
   * number of products under that brand rather than however many happened to
   * match the text search.
   */
  const brandRows: FacetSuggestion[] = vocabulary.brands
    .filter((brand) => norm(brand.name).includes(needle))
    .sort((a, b) => b.count - a.count)
    .map((brand) => ({
      kind: "brand" as const,
      id: `brand:${brand.name}`,
      href: `/products?brand=${encodeURIComponent(brand.name)}`,
      label: brand.name,
      count: brand.count,
    }))

  const categoryRows: FacetSuggestion[] = vocabulary.categories
    .map((entry) => {
      const option = CATEGORY_OPTIONS.find((o) => o.value === entry.value)
      return option ? { ...entry, label: option.label } : null
    })
    .filter((entry): entry is { value: string; count: number; label: string } => !!entry)
    .filter((entry) => norm(entry.label).includes(needle))
    .sort((a, b) => b.count - a.count)
    .map((entry) => ({
      kind: "category" as const,
      id: `cat:${entry.value}`,
      href: `/products?cat=${entry.value}`,
      label: entry.label,
      count: entry.count,
    }))

  /* Brands first: a brand is the more specific thing to have typed. */
  const facets = [...brandRows, ...categoryRows].slice(0, MAX_FACETS)

  return {
    products: productRows,
    facets,
    /* Render order, which is the order ↑/↓ must walk. */
    flat: [...facets, ...productRows],
  }
}

/**
 * Splits a label around the matched run so the dropdown can embolden it.
 *
 * Returns plain segments rather than HTML — the caller renders them as elements,
 * so a product title containing markup characters can never become markup.
 * Matching is case-insensitive on the first occurrence only, which is what a
 * reader's eye goes to anyway.
 */
export const highlight = (
  text: string,
  query: string
): Array<{ text: string; match: boolean }> => {
  const needle = norm(query)
  if (!needle) return [{ text, match: false }]

  const index = text.toLowerCase().indexOf(needle)
  if (index === -1) return [{ text, match: false }]

  const segments: Array<{ text: string; match: boolean }> = []
  if (index > 0) segments.push({ text: text.slice(0, index), match: false })
  segments.push({ text: text.slice(index, index + needle.length), match: true })
  if (index + needle.length < text.length) {
    segments.push({ text: text.slice(index + needle.length), match: false })
  }

  return segments
}
