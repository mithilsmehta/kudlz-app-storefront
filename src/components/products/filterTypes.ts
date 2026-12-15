import { getTagValues, MERCH_TAG_GROUP, TAG_GROUPS, type TagGroup } from "@/lib/productTags"
/**
 * Shared filter/sort vocabulary for the /products page.
 *
 * Kept separate from page.tsx so every filter component
 * imports the same options and types.
 */

import { Product } from "@/lib/api"
import { searchWords } from "@/lib/productTitle"
import { matchesBreedSlug } from "@/lib/breedProducts"
import { CategoryTree, matchesCategoryFilter } from "@/lib/categoryTree"
import {
  getBrand,
  getCategory,
  getCheapestPrice,
  getInStock,
  getPetTypes,
  getSubcategory,
  PetType,
  ProductCategory,
} from "@/lib/productFacets"

export type PriceRangeId = "under-500" | "500-1000" | "1000-2000" | "2000-plus"

export interface PriceRangeOption {
  id: PriceRangeId
  label: string
  min: number
  max: number
}

/**
 * Existing price presets.
 */

export const PRICE_RANGES: PriceRangeOption[] = [
  { id: "under-500", label: "Under ₹500", min: 0, max: 500 },
  { id: "500-1000", label: "₹500 to ₹1,000", min: 500, max: 1000 },
  { id: "1000-2000", label: "₹1,000 to ₹2,000", min: 1000, max: 2000 },
  { id: "2000-plus", label: "Over ₹2,000", min: 2000, max: Infinity },
]

export const CATEGORY_OPTIONS: {
  value: ProductCategory
  label: string
}[] = [
  {
    value: "food",
    label: "Food",
  },
  {
    value: "toys",
    label: "Toys",
  },
  {
    value: "grooming-health",
    label: "Grooming & Health",
  },
  {
    value: "accessories",
    label: "Accessories",
  },
  {
    value: "litter-habitat",
    label: "Litter & Habitat",
  },
  {
    value: "treats",
    label: "Treats",
  },
  {
    value: "fashion",
    label: "Fashion",
  },
]

export const PET_TYPE_OPTIONS: {
  value: PetType
  label: string
}[] = [
  {
    value: "dogs",
    label: "Dogs",
  },
  {
    value: "cats",
    label: "Cats",
  },
]

export interface Filters {
  tags: string[]
  petType: PetType[]
  category: ProductCategory[]

  /**
   * Taxonomy subcategory slugs.
   */

  subcategory: string[]

  /**
   * Medusa product-category handles, e.g. "dogs-dog-food-puppy-food".
   *
   * The live category tree, as opposed to `category` (the coarse
   * food/treats/toys metadata enum) and `subcategory` (the taxonomy slugs the
   * mega menu links with). All three coexist: the tree is what the sidebar
   * shows and what a shopper picks, while the other two keep older links and
   * mega-menu hrefs filtering exactly as they did.
   */
  categoryHandles: string[]

  breed: string[]
  brand: string[]
  priceRange: PriceRangeId | null
  inStockOnly: boolean
}

export const EMPTY_FILTERS: Filters = {
  tags: [],
  petType: [],
  category: [],
  subcategory: [],
  categoryHandles: [],
  breed: [],
  brand: [],
  priceRange: null,
  inStockOnly: false,
}

export const hasActiveFilters = (filters: Filters): boolean =>
  filters.tags.length > 0 ||
  filters.petType.length > 0 ||
  filters.category.length > 0 ||
  filters.subcategory.length > 0 ||
  filters.categoryHandles.length > 0 ||
  filters.breed.length > 0 ||
  filters.brand.length > 0 ||
  filters.priceRange !== null ||
  filters.inStockOnly

export const activeFilterCount = (filters: Filters): number =>
  filters.tags.length +
  filters.petType.length +
  filters.category.length +
  filters.subcategory.length +
  filters.categoryHandles.length +
  filters.breed.length +
  filters.brand.length +
  (filters.priceRange !== null ? 1 : 0) +
  (filters.inStockOnly ? 1 : 0)

export type SortKey =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "name-asc"
  | "name-desc"

export const SORT_OPTIONS: {
  value: SortKey
  label: string
}[] = [
  {
    value: "featured",
    label: "Featured",
  },
  {
    value: "price-asc",
    label: "Price: Low to High",
  },
  {
    value: "price-desc",
    label: "Price: High to Low",
  },
  {
    value: "newest",
    label: "Newest",
  },
  {
    value: "name-asc",
    label: "Name: A to Z",
  },
  {
    value: "name-desc",
    label: "Name: Z to A",
  },
]

export type ViewMode = "grid" | "list"

export const toggleValue = <T>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

/**
 * ============================================================
 * THE FILTER PREDICATE
 * ============================================================
 *
 * One place that decides whether a product belongs in the listing, so the
 * numbers beside the checkboxes and the products behind them can never
 * disagree. It used to live inline in /products/page.tsx, where only the
 * listing used it; the facet counts were tallied separately over the whole
 * catalogue and therefore answered a different question.
 *
 * `skip` leaves one dimension out. That is what a facet count needs: the
 * number beside "raw 1" should be how many products ticking it would add,
 * which means counting against everything else the shopper has already
 * chosen but not against the category group itself — otherwise every
 * unticked box in a group reads zero.
 *
 * Search and `?category=` are not dimensions here. They are applied always,
 * because neither has a facet whose count could be affected.
 */
export type FacetDimension =
  | TagGroup
  | "petType"
  | "category"
  | "categoryGroup"
  | "breed"
  | "brand"
  | "price"
  | "stock"

export interface FilterContext {
  categoryTree: CategoryTree
  search: string
  medusaCategory: string | null
}

/**
 * How many results each filter option would give, counted on the server
 * (lib/productListing.ts) against every OTHER filter already applied.
 */
export interface FacetCounts {
  tags: Record<TagGroup, Record<string, number>>
  brand: Record<string, number>
  price: Partial<Record<PriceRangeId, number>>
}

/*
 * SEARCHING BY LIFE STAGE ("Senior" in the Dogs / Cats menus links to ?q=senior).
 *
 * A plain title substring let in products that merely mention the word and are
 * meant for a younger animal ("Puppy ... (not for senior dogs)", starter / junior
 * ranges). For a senior search a product now counts only when its life-stage
 * tags say senior, or, when it has no life-stage tags, when its title says
 * senior / mature and does not say it is a puppy / kitten / junior / starter
 * product. Any other search term keeps the plain title match.
 */
const SENIOR_WORDS = /\b(senior|seniors|mature|ageing|aging)\b|\b[78]\+/i
const YOUNG_WORDS = /\b(puppy|puppies|kitten|kittens|junior|starter|baby|growth)\b/i
/** Products made for small breeds are not what a senior-dog search is after, so they are left out of it. */
const SMALL_BREED_WORDS = /\b(small|mini|toy|x[- ]?small)[ -]+(breed|breeds|dog|dogs)\b/i

/*
 * Every word typed has to appear in the title or the brand, in any order, with
 * apostrophes ignored ("natures protection" finds "Nature's Protection ...", and
 * "natures adult" finds adult food whose title no longer repeats the brand).
 */
const matchesSearch = (product: Product, needle: string): boolean => {
  const title = product.title.toLowerCase()
  const haystack = searchWords(`${product.title} ${getBrand(product) ?? ""}`).join(" ")
  if (!searchWords(needle).every((word) => haystack.includes(word))) return false
  if (needle !== "senior" && needle !== "mature") return true
  if (SMALL_BREED_WORDS.test(title)) return false
  const stages = getTagValues(product, "life-stage")
  if (stages.length) return stages.includes("senior")
  return SENIOR_WORDS.test(title) && !YOUNG_WORDS.test(title)
}

export const matchesFilters = (
  product: Product,
  filters: Filters,
  context: FilterContext,
  skip?: FacetDimension,
): boolean => {
  for (const group of [...Object.keys(TAG_GROUPS), MERCH_TAG_GROUP]) {
    if (skip === group) continue
    const selected = filters.tags.filter((tag) => tag.startsWith(`${group}:`))
    if (selected.length && !selected.some((tag) =>
      getTagValues(product, group).includes(tag.slice(group.length + 1)))) return false
  }
  if (skip !== "petType" && filters.petType.length) {
    // `some`, not equality: a product for dogs AND cats has to survive the
    // Dogs filter and the Cats filter, not just whichever came first.
    const petTypes = getPetTypes(product)
    if (!filters.petType.some((t) => petTypes.includes(t))) return false
  }

  if (skip !== "category" && filters.category.length) {
    if (!filters.category.includes(getCategory(product) as ProductCategory)) {
      return false
    }
  }

  /*
   * ONE CATEGORY DIMENSION, NOT TWO.
   *
   * `subcategory` (taxonomy slugs, e.g. "dry-food", written by the mega menu
   * and the /dogs and /cats pages) and `categoryHandles` (live Medusa
   * handles, e.g. "raw-1", ticked in the Shop by Category tree) are two
   * vocabularies for the same question: which part of the catalogue.
   *
   * They used to be AND-ed, and that made the two mutually exclusive in
   * practice. Arriving from Dogs > Dog Food > Dry Food puts `sub=dry-food` on
   * the URL; a product added by hand in Medusa Admin has no metadata, so
   * lib/categoryFacets.ts derives its subcategory from its own category name
   * ("raw 1" -> "raw-1"), which can never equal a slug transcribed from the
   * supplier spreadsheet. Ticking that category therefore intersected to
   * nothing, every time, no matter how the product was set up in the admin.
   *
   * OR-ing them also matches how every other group in this sidebar behaves —
   * two ticked boxes widen the results, they do not narrow them — and the
   * shopper sees one row of category chips, not two kinds.
   *
   * Each taxonomy slug is tried against the tree as well, so a category
   * created in the admin whose handle happens to match a mega-menu slug
   * filters correctly without anybody stamping metadata on its products.
   */
  if (skip !== "categoryGroup") {
    const handles = [...filters.categoryHandles, ...filters.subcategory]
    if (handles.length) {
      const subcategory = getSubcategory(product)
      const byMetadata =
        !!subcategory && filters.subcategory.includes(subcategory)
      const byTree = matchesCategoryFilter(
        product,
        handles,
        context.categoryTree,
      )
      if (!byMetadata && !byTree) return false
    }
  }

  if (skip !== "breed" && filters.breed.length) {
    // Via the breed registry, not a literal tag compare — the catalogue
    // spells some breeds differently from the filter slug (labrador vs
    // labrador-retriever), which silently emptied those facets.
    if (!filters.breed.some((b) => matchesBreedSlug(product, b))) return false
  }

  if (skip !== "brand" && filters.brand.length) {
    const brand = getBrand(product)
    if (!brand || !filters.brand.includes(brand)) return false
  }

  if (skip !== "price" && filters.priceRange) {
    const range = PRICE_RANGES.find((r) => r.id === filters.priceRange)
    const price = getCheapestPrice(product)
    // Half-open [min, max): a product at exactly ₹500 is in "₹500 to ₹1,000" only, not in "Under ₹500" too.
    if (range && (price === null || price < range.min || price >= range.max)) {
      return false
    }
  }

  if (skip !== "stock" && filters.inStockOnly && !getInStock(product)) {
    return false
  }

  if (
    context.medusaCategory &&
    !(product.categories ?? []).some((c) => c.id === context.medusaCategory)
  ) {
    return false
  }

  const needle = context.search.trim().toLowerCase()
  if (needle && !matchesSearch(product, needle)) return false

  return true
}
