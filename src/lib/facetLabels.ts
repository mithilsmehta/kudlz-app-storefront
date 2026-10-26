/**
 * ============================================================
 * FACET VOCABULARY — ONE DEFINITION OF EACH REFINEMENT
 * ============================================================
 *
 * A facet is named four different ways depending on who is speaking:
 *
 *   `pet_types`   the key Meilisearch puts in its facet distribution
 *   `pet_type`    the key /store/search accepts as a filter
 *   `pet`         the URL parameter /products has always used
 *   "Dogs"        what the shopper reads
 *
 * Before this file, those four spellings were re-derived wherever they were
 * needed — the suggestion dropdown built `/products?cat=food` by hand, the
 * results page kept its own slug→label maps, and the listing page owned the
 * URL parameter names. Adding a facet meant finding all three. Now a facet is
 * described once, and every one of those callers reads it from here.
 *
 * The URL parameter names deliberately match the ones /products already uses,
 * so a filter means the same thing on both listing pages and a link can be
 * moved between them without rewriting its query string.
 */

import {
  CATEGORY_OPTIONS,
  PET_TYPE_OPTIONS,
} from "@/components/products/filterTypes"
import type { SearchFilters } from "@/lib/api"

/** "grain-free-puppy" -> "Grain Free Puppy", for slugs with no fixed label. */
export const titleCase = (slug: string) =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

const CATEGORY_LABELS = new Map(
  CATEGORY_OPTIONS.map((option) => [option.value as string, option.label]),
)
const PET_TYPE_LABELS = new Map(
  PET_TYPE_OPTIONS.map((option) => [option.value as string, option.label]),
)

export interface FacetSpec {
  /** The key in the facet distribution /store/search returns. */
  facetKey: string
  /** The key searchProducts() wants when filtering by it. */
  filterKey: keyof SearchFilters
  /** The URL parameter, shared with /products. */
  param: string
  /**
   * The joining word in a scoped suggestion — "adult food IN Dry Food",
   * "adult food BY Royal Canin", "adult food FOR Dogs". A preposition rather
   * than a colon because the row has to read as a phrase the shopper might
   * have typed, which is the whole point of the suggestion.
   */
  preposition: string
  label: (value: string) => string
}

/**
 * In the order a suggestion list should offer them.
 *
 * Subcategory leads because it is the refinement that actually narrows a pet
 * catalogue — "food" is 196 of 393 products and tells a shopper nothing, while
 * "Dry Food" and "Wet Food" split it into the two things they were choosing
 * between. Category is kept last for the same reason: it is the coarsest cut
 * and earns its place only when nothing finer matched.
 */
export const FACET_SPECS: FacetSpec[] = [
  {
    facetKey: "subcategory",
    filterKey: "subcategory",
    param: "sub",
    preposition: "in",
    label: titleCase,
  },
  {
    facetKey: "brand",
    filterKey: "brand",
    param: "brand",
    preposition: "by",
    /* Brands are stored exactly as they are written. */
    label: (value) => value,
  },
  {
    facetKey: "pet_types",
    filterKey: "pet_type",
    param: "pet",
    preposition: "for",
    label: (value) => PET_TYPE_LABELS.get(value) ?? titleCase(value),
  },
  {
    facetKey: "category",
    filterKey: "category",
    param: "cat",
    preposition: "in",
    label: (value) => CATEGORY_LABELS.get(value) ?? titleCase(value),
  },
]

const BY_PARAM = new Map(FACET_SPECS.map((spec) => [spec.param, spec]))

/** The search URL for a query narrowed to one facet value. */
export const scopedSearchHref = (
  query: string,
  spec: FacetSpec,
  value: string,
): string =>
  `/search?q=${encodeURIComponent(query)}` +
  `&${spec.param}=${encodeURIComponent(value)}`

/**
 * The refinement carried in a URL, if there is one.
 *
 * Only the first recognised parameter is honoured. /search refines by one facet
 * at a time — that is what its chip rail does — so a link carrying two would
 * have to either drop one silently or grow a multi-facet UI that nothing
 * produces. Taking the first keeps the URL and the visible state in step.
 */
export const readFacetParam = (
  params: URLSearchParams,
): { spec: FacetSpec; value: string } | null => {
  for (const spec of FACET_SPECS) {
    const value = params.get(spec.param)
    if (value?.trim()) return { spec, value: value.trim() }
  }
  return null
}

export const facetSpecByParam = (param: string): FacetSpec | undefined =>
  BY_PARAM.get(param)
