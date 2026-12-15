import { getTagValues, MERCH_TAG_GROUP, TAG_GROUPS, type TagGroup } from "@/lib/productTags"
/**
 * ============================================================
 * /products — THE LISTING, WORKED OUT ON THE SERVER
 * ============================================================
 *
 * Everything /products shows is decided here from the URL and the catalogue:
 * which products match, how they sort, the page of PAGE_SIZE, the count
 * beside every filter, the aisle pills, the breadcrumb and the heading. The
 * page runs this on the server against the cached catalogue (getCatalogue),
 * so the browser receives one page of products and the numbers, never the
 * whole catalogue.
 *
 * The filter predicate itself is filterTypes' matchesFilters, unchanged, so
 * what a filter matches is the same as when this ran in the browser.
 */

import type { CategoryRow, Product } from "@/lib/api"
import { buildCategoryTree, EMPTY_CATEGORY_TREE, rootsForPets } from "@/lib/categoryTree"
import { BREEDS } from "@/lib/homeContent"
import { compareTitles } from "@/lib/productTitle"
import { getBrand, getCheapestPrice, type PetType, type ProductCategory } from "@/lib/productFacets"
import { catsMenu, dogsMenu, findItemWithCategory } from "@/lib/taxonomy"
import {
  CATEGORY_OPTIONS,
  type FacetCounts,
  type FacetDimension,
  type Filters,
  matchesFilters,
  PET_TYPE_OPTIONS,
  PRICE_RANGES,
  SORT_OPTIONS,
  type SortKey,
  type ViewMode,
} from "@/components/products/filterTypes"

export const PAGE_SIZE = 12

/*
 * Prices compare as numbers (the cheapest variant's price, the one the card
 * shows as "from"). A product with no price always goes LAST, in either
 * direction; ties fall back to A to Z so the order never depends on the
 * catalogue's arrival order. (Infinity - Infinity is NaN, hence the explicit
 * missing-price handling.)
 */
const byPrice = (direction: 1 | -1) => (a: Product, b: Product) => {
  const pa = getCheapestPrice(a)
  const pb = getCheapestPrice(b)
  if (pa === null && pb === null) return compareTitles(a.title, b.title)
  if (pa === null) return 1
  if (pb === null) return -1
  return (pa - pb) * direction || compareTitles(a.title, b.title)
}

const SORT_COMPARATORS: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: () => 0,
  "price-asc": byPrice(1),
  "price-desc": byPrice(-1),
  newest: (a, b) =>
    new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime() || compareTitles(a.title, b.title),
  "name-asc": (a, b) => compareTitles(a.title, b.title),
  "name-desc": (a, b) => compareTitles(b.title, a.title),
}

const isSortKey = (value: string | null): value is SortKey =>
  !!value && SORT_OPTIONS.some((o) => o.value === value)

/** The listing's state, exactly as the URL carries it. */
export interface ListingQuery {
  filters: Filters
  sort: SortKey
  view: ViewMode
  search: string
  /** See MEDUSA CATEGORY below. */
  medusaCategory: string | null
  page: number
}

export const parseListingQuery = (params: URLSearchParams): ListingQuery => {
  const sort = params.get("sort")
  return {
    filters: {
      tags: (params.get("tags")?.split(",") ?? []).filter((tag) => [...Object.keys(TAG_GROUPS), MERCH_TAG_GROUP].some((group) => tag.startsWith(`${group}:`) && tag.length > group.length + 1)),
      petType: (params.get("pet")?.split(",") ?? []).filter((v): v is PetType => PET_TYPE_OPTIONS.some((o) => o.value === v)),
      category: (params.get("cat")?.split(",") ?? []).filter((v): v is ProductCategory => CATEGORY_OPTIONS.some((o) => o.value === v)),
      subcategory: params.get("sub")?.split(",").filter(Boolean) ?? [],
      categoryHandles: params.get("c")?.split(",").filter(Boolean) ?? [],
      breed: params.get("breed")?.split(",").filter(Boolean) ?? [],
      brand: params.get("brand")?.split(",").filter(Boolean) ?? [],
      priceRange: PRICE_RANGES.find((r) => r.id === params.get("price"))?.id ?? null,
      inStockOnly: params.get("stock") === "1",
    },
    sort: isSortKey(sort) ? sort : "featured",
    view: params.get("view") === "list" ? "list" : "grid",
    search: params.get("q") || "",
    medusaCategory: params.get("category"),
    page: Math.min(50, Math.max(1, Math.floor(Number(params.get("page"))) || 1)),
  }
}

export const buildListingQueryString = ({ filters, sort, view, search, medusaCategory, page }: ListingQuery): string => {
  const params = new URLSearchParams()
  if (filters.tags.length) params.set("tags", filters.tags.join(","))
  // Kept in the URL, so a category listing survives reload, back and being shared.
  if (medusaCategory) params.set("category", medusaCategory)
  if (filters.petType.length) params.set("pet", filters.petType.join(","))
  if (filters.category.length) params.set("cat", filters.category.join(","))
  if (filters.subcategory.length) params.set("sub", filters.subcategory.join(","))
  if (filters.categoryHandles.length) params.set("c", filters.categoryHandles.join(","))
  if (filters.breed.length) params.set("breed", filters.breed.join(","))
  if (filters.brand.length) params.set("brand", filters.brand.join(","))
  if (filters.priceRange) params.set("price", filters.priceRange)
  if (filters.inStockOnly) params.set("stock", "1")
  if (sort !== "featured") params.set("sort", sort)
  if (view !== "grid") params.set("view", view)
  if (search.trim()) params.set("q", search.trim())
  if (page > 1) params.set("page", String(page))
  return params.toString()
}

// ============================================================
// MEDUSA CATEGORY  (`?category=<id-or-name>`)
// ============================================================
//
// Two different things arrive on this param, and they need opposite handling.
//
//   - A PET DEPARTMENT ("Dogs", "Cats") from the Footer or ShopByPet. No
//     product is filed directly under these — they are the mega menu's
//     taxonomy, not the tree the catalogue sits in — so filtering the
//     catalogue by such an id would empty the page. These are translated into
//     the pet-type facet instead, and the param is dropped.
//
//   - A REAL CATALOGUE CATEGORY ("Dog Dry Food", "Pet Fashion", ...) from the
//     homepage category rail. Products do carry these, so the id is applied
//     directly as a filter and kept in the URL.
//
// Anything else — an id from a database that no longer exists, a hand-edited
// URL — matches no product and no map entry, so it is dropped rather than
// emptying the listing.
const LEGACY_CATEGORY_TO_PET_TYPES: Record<string, PetType[]> = {
  Dogs: ["dogs"],
  Cats: ["cats"],
}

/**
 * The query with `?category=` resolved. Returns the same object when nothing
 * changed, so the page can tell whether to redirect to the clean URL.
 */
export const resolveMedusaCategory = (
  query: ListingQuery,
  products: Product[],
  departments: Array<{ id: string; name: string }>,
): ListingQuery => {
  const id = query.medusaCategory
  if (!id) return query
  const match = departments.find((c) => c.id === id || c.name === id)
  const petTypes = match ? LEGACY_CATEGORY_TO_PET_TYPES[match.name] : undefined
  if (petTypes) {
    return {
      ...query,
      medusaCategory: null,
      filters: query.filters.petType.length ? query.filters : { ...query.filters, petType: petTypes },
    }
  }
  if (!products.some((p) => (p.categories ?? []).some((c) => c.id === id))) {
    return { ...query, medusaCategory: null }
  }
  return query
}

export interface Crumb {
  label: string
  href?: string
}

export interface Aisle {
  handle: string
  name: string
  count: number
}

/** Everything the listing renders, small enough to send to the browser. */
export interface Listing {
  query: ListingQuery
  /** The page actually shown (the URL's, clamped to the last page). */
  page: number
  pageCount: number
  total: number
  firstIndex: number
  products: Product[]
  fromPrice: number | null
  counts: FacetCounts
  aisles: Aisle[]
  /** Results across every aisle, for the "All" pill. */
  allAislesCount: number
  /** Names for the selected category handles, for the filter chips. */
  categoryLabels: Record<string, string>
  breadcrumbs: Crumb[]
  heading: string
  /** The selection named above the grid on desktop. */
  toolbarLabel: string
  /** "dogs" / "cats" when one pet is chosen, for the search placeholder. */
  petNoun: string | null
}

/** How many products each filter option would leave, from the per-group product lists. */
const countFacets = (lists: { tags: Record<TagGroup, Product[]>; brand: Product[]; price: Product[] }): FacetCounts => {
  const tags = {} as FacetCounts["tags"]
  for (const group of Object.keys(TAG_GROUPS) as TagGroup[]) {
    const counts: Record<string, number> = {}
    for (const product of lists.tags[group]) {
      for (const value of getTagValues(product, group)) counts[value] = (counts[value] ?? 0) + 1
    }
    tags[group] = counts
  }

  const brand: Record<string, number> = {}
  for (const product of lists.brand) {
    const name = getBrand(product)
    if (name) brand[name] = (brand[name] ?? 0) + 1
  }

  const price: FacetCounts["price"] = {}
  for (const product of lists.price) {
    const amount = getCheapestPrice(product)
    if (amount === null) continue
    for (const range of PRICE_RANGES) {
      if (amount >= range.min && amount < range.max) price[range.id] = (price[range.id] ?? 0) + 1
    }
  }

  return { tags, brand, price }
}

export const buildListing = (
  query: ListingQuery,
  catalogue: Product[],
  categoryRows: CategoryRow[],
): Listing => {
  const { filters, sort, search, medusaCategory } = query

  /*
   * TWO TREES, DELIBERATELY.
   *
   * `categoryTree` is built over the whole catalogue and is the one the
   * filter PREDICATE resolves handles against, plus the one the chips read
   * their labels from. It has to stay complete: buildCategoryTree prunes
   * branches that count zero, and a pruned handle is a handle
   * matchesCategoryFilter can no longer resolve, which would quietly turn a
   * selection into "matches nothing" the moment another filter narrowed the
   * catalogue past it.
   *
   * `countsTree` below is the one the aisle pills render, counted against only
   * the products that survive the other filters.
   */
  const categoryTree = categoryRows.length === 0 ? EMPTY_CATEGORY_TREE : buildCategoryTree(categoryRows, catalogue)
  const context = { categoryTree, search, medusaCategory }

  const matching = catalogue.filter((p) => matchesFilters(p, filters, context))
  const sorted = [...matching].sort(SORT_COMPARATORS[sort])

  /*
   * What each filter group counts against.
   *
   * A group is counted over the products that pass every OTHER filter, so the
   * number beside a box is how many results ticking it would produce. It is
   * NOT counted against itself, because a group's own boxes are OR-ed:
   * including it would make every unticked box in a group read zero as soon
   * as one box in it was ticked.
   */
  const forDimension = (dimension: FacetDimension) =>
    catalogue.filter((p) => matchesFilters(p, filters, context, dimension))
  const categoryGroup = forDimension("categoryGroup")
  const counts = countFacets({
    tags: Object.fromEntries((Object.keys(TAG_GROUPS) as TagGroup[]).map((group) => [group, forDimension(group)])) as Record<TagGroup, Product[]>,
    brand: forDimension("brand"),
    price: forDimension("price"),
  })

  /* Aisle pills: one level under the departments for the selected pet, with
   * the branches that can no longer return a product pruned away. */
  const countsTree = categoryRows.length === 0 ? EMPTY_CATEGORY_TREE : buildCategoryTree(categoryRows, categoryGroup)
  const otherPet = filters.petType.length === 1 ? (filters.petType[0] === "dogs" ? /\bcats?\b/i : /\bdogs?\b/i) : null
  const aisles = rootsForPets(countsTree, filters.petType)
    .flatMap((root) => (root.children.length ? root.children : [root]))
    // A shared department ("Pet Fashion") has a child per species; keep the selected one's.
    .filter((aisle) => !otherPet?.test(aisle.name))
    .map((aisle) => ({ handle: aisle.handle, name: aisle.name, count: aisle.count }))

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(query.page, pageCount)
  const firstIndex = (page - 1) * PAGE_SIZE

  const fromPrice = sorted.reduce<number | null>((min, p) => {
    const price = getCheapestPrice(p)
    return price !== null && (min === null || price < min) ? price : min
  }, null)

  /* The active catalogue category's name, read off the products: the
   * department list doesn't carry this tree. */
  const medusaCategoryLabel = medusaCategory
    ? catalogue.flatMap((p) => p.categories ?? []).find((c) => c.id === medusaCategory)?.name ?? null
    : null

  const activePetLabel =
    filters.petType.length === 1 ? PET_TYPE_OPTIONS.find((o) => o.value === filters.petType[0])?.label ?? null : null

  /*
   * The "Pet Fashion" nav link (useNavLinks.ts) unions the Dogs Fashion and
   * Cats Fashion top-level categories via ?c=, rather than linking to a
   * dedicated route — see matchesCategoryFilter in categoryTree.ts. Detected
   * here only for the heading/breadcrumb label.
   */
  const isPetFashionView =
    filters.categoryHandles.length === 2 &&
    ["kudlz-pet-fashion", "kudlz-cats-fashion"].every((h) => filters.categoryHandles.includes(h))

  // Deepest single selection wins, so the trail reads like the mega-menu path
  // that would have produced it. Multi-select combinations fall back to the
  // plain "Products" crumb: no one path represents "3 categories at once".
  const breadcrumbs = ((): Crumb[] => {
    const base = [{ label: "Home", href: "/" }]
    if (filters.subcategory.length === 1 && activePetLabel) {
      const menu = filters.petType[0] === "dogs" ? dogsMenu : catsMenu
      const found = findItemWithCategory(menu, filters.subcategory[0])
      return [
        ...base,
        { label: activePetLabel, href: `/products?pet=${filters.petType[0]}` },
        ...(found ? [{ label: found.categoryLabel }, { label: found.itemLabel }] : []),
      ]
    }
    if (medusaCategoryLabel) return [...base, { label: "Products", href: "/products" }, { label: medusaCategoryLabel }]
    if (isPetFashionView) return [...base, { label: "Products", href: "/products" }, { label: "Pet Fashion" }]
    if (filters.breed.length === 1) {
      const breedLabel = BREEDS.find((b) => b.slug === filters.breed[0])?.name ?? filters.breed[0]
      return [...base, { label: "Shop By Breed", href: "/products?pet=dogs" }, { label: breedLabel }]
    }
    return [
      ...base,
      activePetLabel ? { label: "Products", href: "/products" } : { label: "Products" },
      ...(activePetLabel ? [{ label: activePetLabel }] : []),
    ]
  })()

  const petNoun = activePetLabel?.toLowerCase() ?? null
  const currentAisle =
    filters.categoryHandles.length === 1 ? aisles.find((a) => a.handle === filters.categoryHandles[0])?.name : undefined

  return {
    query,
    page,
    pageCount,
    total: sorted.length,
    firstIndex,
    products: sorted.slice(firstIndex, firstIndex + PAGE_SIZE),
    fromPrice,
    counts,
    aisles,
    allAislesCount: categoryGroup.length,
    categoryLabels: Object.fromEntries(
      filters.categoryHandles.map((handle) => [handle, categoryTree.byHandle.get(handle)?.name ?? handle]),
    ),
    breadcrumbs,
    heading: isPetFashionView ? "Pet Fashion" : petNoun ? `Shop for ${petNoun}` : "All products",
    toolbarLabel: currentAisle ?? medusaCategoryLabel ?? activePetLabel ?? "All products",
    petNoun,
  }
}
