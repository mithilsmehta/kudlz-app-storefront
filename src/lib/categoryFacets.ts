/**
 * ============================================================
 * FACETS DERIVED FROM THE CATEGORY TREE
 * ============================================================
 *
 * Fills in the `metadata` facets a product is missing, by reading where it
 * sits in Medusa's own category tree.
 *
 * THE PROBLEM THIS SOLVES. Every filter on this storefront except the category
 * tree itself reads `product.metadata` — `petType`, `category`, `subcategory`
 * (see lib/productFacets.ts). The seeded and imported catalogue carries all
 * three. A product added by hand in Medusa Admin carries none of them: the
 * admin's Organize panel writes the category RELATION, and there is no
 * metadata editor step that anybody would think to do. The result was a
 * product that looked correctly filed in the admin, showed a count of 1 beside
 * its category in the storefront filter, and then produced "No products found"
 * the moment Pet Type or Category was also ticked — because those two facets
 * read metadata that was never written.
 *
 * So the chain a product sits in becomes the fallback for all three. A product
 * filed under Dogs › Dog Food › Raw and frozen food is a dogs product in the
 * food category with the subcategory "raw-and-frozen-food", whether or not
 * anybody typed that into a metadata field.
 *
 * NOTHING IS EVER OVERWRITTEN. A product that already carries a facet keeps
 * it, so the imported catalogue behaves exactly as it did — this only ever
 * fills a blank. Where a product has neither metadata nor a category, it stays
 * blank, which is the honest answer.
 *
 * THIS MODULE HAS NO RUNTIME IMPORTS, deliberately. It is pulled in by
 * lib/api.ts, which lib/productFacets.ts already imports; taking a value
 * import from either would close a cycle. Everything it needs from them is a
 * type, which is erased at compile time.
 */

import type { CategoryRow, Product } from "@/lib/api"
import type { PetType, ProductCategory } from "@/lib/productFacets"

/** Same slug shape as lib/slugify.ts, inlined to keep this module importless. */
const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

/*
 * Word-boundary matching so "Aquatics" is not a cat department and a future
 * "Catnip Toys" is not either.
 */
const DOG_NAME = /\bdogs?\b/i
const CAT_NAME = /\bcats?\b/i

/**
 * Category name → the coarse `ProductCategory` enum the "Category" filter
 * group and several other pages key off.
 *
 * Ordered, and the order matters: "Dog Treats & Chews" contains neither
 * "food" nor "toy" but does contain "treat", and "Cat Litter Supplies" must
 * reach litter-habitat before anything else claims it. The first rule that
 * matches any name in the chain, walking up from the leaf, wins — so "Adult"
 * (which matches nothing) inherits "food" from its parent "Dog Dry Food".
 */
const COARSE_RULES: Array<[RegExp, ProductCategory]> = [
  [/\btreats?\b|\bchews?\b/i, "treats"],
  [/\bfood\b|\bdiet\b|\bnutrition\b/i, "food"],
  [/\btoys?\b|\bscratchers?\b/i, "toys"],
  [/\blitter\b|\bhabitat\b/i, "litter-habitat"],
  [/\bfashion\b|\bclothing\b|\bwear\b|\bfrocks?\b|\bkurtas?\b/i, "fashion"],
  [
    /\bgrooming\b|\bhygiene\b|\bpharmacy\b|\bhealth\b|\bwellness\b|\bsupplements?\b/i,
    "grooming-health",
  ],
  [
    /\bbowls?\b|\bfeeders?\b|\bbeds?\b|\bmats?\b|\btents?\b|\bwalk\b|\btravel\b|\baccessor/i,
    "accessories",
  ],
]

export interface CategoryFacets {
  pets: PetType[]
  category: ProductCategory | null
  subcategory: string | null
}

export type CategoryFacetIndex = Map<string, CategoryFacets>

/**
 * Category id → the facets a product filed under it should inherit.
 *
 * Built once per category-tree fetch and reused for every product, because
 * resolving a chain per product per render would walk the same parents
 * hundreds of times.
 */
export const buildCategoryFacetIndex = (
  rows: CategoryRow[],
): CategoryFacetIndex => {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const index: CategoryFacetIndex = new Map()

  for (const row of rows) {
    // Leaf first, then each ancestor — the order the rules below rely on.
    const chain: CategoryRow[] = []
    let current: CategoryRow | undefined = row
    const seen = new Set<string>()
    while (current && !seen.has(current.id)) {
      seen.add(current.id)
      chain.push(current)
      current = current.parent_category_id
        ? byId.get(current.parent_category_id)
        : undefined
    }

    const pets = new Set<PetType>()
    for (const node of chain) {
      if (DOG_NAME.test(node.name)) pets.add("dogs")
      if (CAT_NAME.test(node.name)) pets.add("cats")
    }

    let category: ProductCategory | null = null
    outer: for (const node of chain) {
      for (const [pattern, value] of COARSE_RULES) {
        if (pattern.test(node.name)) {
          category = value
          break outer
        }
      }
    }

    index.set(row.id, {
      pets: [...pets],
      category,
      subcategory: slugify(row.name) || null,
    })
  }

  return index
}

/**
 * The facets a product inherits from everywhere it is filed.
 *
 * DEEPEST CATEGORY WINS for the subcategory, because that is the specific one:
 * the imported catalogue assigns both "Pet Fashion" and "T-Shirts", and
 * "t-shirts" is the useful answer. Depth is counted from the index rather than
 * trusted from the response, whose order means nothing.
 */
const facetsForProduct = (
  product: Product,
  index: CategoryFacetIndex,
  depthOf: Map<string, number>,
): CategoryFacets => {
  const pets = new Set<PetType>()
  let category: ProductCategory | null = null
  let subcategory: string | null = null
  let deepest = -1

  for (const assigned of product.categories ?? []) {
    const facets = index.get(assigned.id)
    if (!facets) continue

    for (const pet of facets.pets) pets.add(pet)
    if (!category) category = facets.category

    const depth = depthOf.get(assigned.id) ?? 0
    if (depth > deepest) {
      deepest = depth
      subcategory = facets.subcategory
    }
  }

  return { pets: [...pets], category, subcategory }
}

/** Depth of every category, so the deepest assignment can be picked out. */
const buildDepths = (rows: CategoryRow[]): Map<string, number> => {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const depths = new Map<string, number>()

  for (const row of rows) {
    let depth = 0
    let current = row.parent_category_id
      ? byId.get(row.parent_category_id)
      : undefined
    const seen = new Set<string>([row.id])
    while (current && !seen.has(current.id)) {
      seen.add(current.id)
      depth += 1
      current = current.parent_category_id
        ? byId.get(current.parent_category_id)
        : undefined
    }
    depths.set(row.id, depth)
  }

  return depths
}

export interface CategoryFacetResolver {
  index: CategoryFacetIndex
  depths: Map<string, number>
}

export const buildCategoryFacetResolver = (
  rows: CategoryRow[],
): CategoryFacetResolver => ({
  index: buildCategoryFacetIndex(rows),
  depths: buildDepths(rows),
})

/**
 * Returns the products with any missing facet filled in from their categories.
 *
 * A NEW OBJECT PER PATCHED PRODUCT, never a mutation of the response. The same
 * product object can be handed to several React trees, and quietly changing a
 * field under them is the kind of bug that shows up as one component
 * disagreeing with another about the same product.
 */
export const withDerivedFacets = (
  products: Product[],
  resolver: CategoryFacetResolver | null,
): Product[] => {
  if (!resolver || resolver.index.size === 0) return products

  return products.map((product) => {
    const metadata = (product.metadata ?? {}) as Record<string, unknown>

    const hasPetType =
      Array.isArray(metadata.petType) ||
      typeof metadata.petType === "string" ||
      Array.isArray(metadata.petTypes)
    const hasCategory = typeof metadata.category === "string"
    const hasSubcategory =
      typeof metadata.subcategory === "string" && metadata.subcategory.trim()

    if (hasPetType && hasCategory && hasSubcategory) return product

    const derived = facetsForProduct(product, resolver.index, resolver.depths)

    const patch: Record<string, unknown> = {}
    if (!hasPetType && derived.pets.length) patch.petType = derived.pets
    if (!hasCategory && derived.category) patch.category = derived.category
    if (!hasSubcategory && derived.subcategory) {
      patch.subcategory = derived.subcategory
    }

    if (Object.keys(patch).length === 0) return product

    return { ...product, metadata: { ...metadata, ...patch } }
  })
}
