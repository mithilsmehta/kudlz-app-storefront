import { getTagValues } from "@/lib/productTags"
/**
 * Reads the filter facets the backend's seed-kudlz-catalog.ts stamps on
 * `product.metadata` (brand, category, subcategory, petType,
 * breeds, inStock). Mirrors the read-metadata-safely
 * pattern in the backend's src/lib/recommendations/product-signals.ts so both
 * layers agree on what a missing/malformed field means.
 *
 * The catalog is Dogs and Cats only — so PetType has exactly these two
 * members and every seeded product carries one.
 */

import { isProductAvailable, Product, ProductVariant } from "@/lib/api"

export type PetType = "dogs" | "cats"

export type ProductCategory =
  | "food"
  | "treats"
  | "toys"
  | "grooming-health"
  | "litter-habitat"
  | "accessories"
  | "fashion"

/**
 * A product's brand: `metadata.brand` when set, else its Medusa collection
 * (brands are managed as collections in admin, and the live catalogue sets no
 * `metadata.brand`), else a `brand` tag.
 */
export const getBrand = (product: Product): string | null => {
  const brand = product.metadata?.brand
  if (typeof brand === "string" && brand.trim()) return canonicalBrand(brand.trim())
  const collection = product.collection?.title?.trim()
  if (collection) return canonicalBrand(collection)
  const fromTag = getTagValues(product, "brand")[0]?.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
  return fromTag ? canonicalBrand(fromTag) : null
}

/*
 * One spelling per brand. The supplier sheets and Medusa Admin spell a few
 * brands several ways ("Nature's Protection" / "Natures Protection",
 * "Groom's Essence" / "GroomEssence", "Origen" for Orijen), and each spelling
 * became its own entry in the Brand filter, its own brand-page match and its own
 * search keyword. Keys are letters and digits only, lower case; values are the
 * names lib/brands.ts registers.
 */
const BRAND_ALIASES: Record<string, string> = {
  groomessence: "GroomEssence",
  groomsessence: "GroomEssence",
  naturesprotection: "Natures Protection",
  natureprotection: "Natures Protection",
  origen: "Orijen",
}

const canonicalBrand = (name: string): string =>
  BRAND_ALIASES[name.toLowerCase().replace(/[^a-z0-9]+/g, "")] ?? name

/**
 * Every pet type a product is for.
 *
 * `metadata.petType` is written as either a single string or an array, because
 * some products are genuinely for both species — grooming wipes and waterless
 * shampoo "for Dogs and Cats" are 13 products in the imported catalog. Storing
 * one value for those made them reachable under only one of the two Pet Type
 * filters, so they vanished from the other.
 */
export const getPetTypes = (product: Product): PetType[] => {
  const species = getTagValues(product, "species").filter((value) => value === "dog" || value === "cat")
  if (species.length) return species.map((value) => value === "dog" ? "dogs" : "cats")
  const petType = product.metadata?.petType
  if (Array.isArray(petType)) {
    return petType.filter((p): p is PetType => p === "dogs" || p === "cats")
  }
  if (petType === "dogs" || petType === "cats") return [petType]

  // The fashion catalogue was imported with the multi-species value under
  // `petTypes` while older catalogue rows use `petType`. Accepting the legacy
  // plural field keeps those products available to both department pages.
  const legacyPetTypes = product.metadata?.petTypes
  if (Array.isArray(legacyPetTypes)) {
    const legacy = legacyPetTypes.filter(
      (p): p is PetType => p === "dogs" || p === "cats",
    )
    if (legacy.length) return legacy
  }

  // A product created or filed in Medusa Admin carries a category relation and
  // no petType metadata at all, so it would belong to neither department page.
  // Fall back to the species its category names ("Cats Fashion", "Dog Dry Food").
  const names = (product.categories ?? []).map((c) => c.name)
  const inferred: PetType[] = []
  if (names.some((n) => /\bdogs?\b/i.test(n))) inferred.push("dogs")
  if (names.some((n) => /\bcats?\b/i.test(n))) inferred.push("cats")
  return inferred
}

/**
 * The product's PRIMARY pet type — the first of getPetTypes.
 *
 * Kept for the callers that compare against a single species (a pet profile's
 * own species in petRecommendations.ts). Filtering and facet counting should
 * use getPetTypes instead, so a dogs-and-cats product is counted under both.
 */
export const getPetType = (product: Product): PetType | null =>
  getPetTypes(product)[0] ?? null

export const getCategory = (product: Product): ProductCategory | null => {
  const category = product.metadata?.category
  return typeof category === "string" ? (category as ProductCategory) : null
}

export const getBreeds = (product: Product): string[] => {
  const breeds = product.metadata?.breeds
  return Array.isArray(breeds) ? breeds.filter((b): b is string => typeof b === "string") : getTagValues(product, "breed")
}

// Taxonomy subcategory slug (e.g. "puppy-food", "dental-treats") — see
// lib/taxonomy.ts, whose slugs the backend seed derives this from. Separate
// from `category`, which stays the coarse food/treats/toys/... enum the rest
// of the filter logic already keys off.
export const getSubcategory = (product: Product): string | null => {
  const subcategory = product.metadata?.subcategory
  return typeof subcategory === "string" && subcategory.trim() ? subcategory.trim() : null
}

/**
 * Whether the product can be bought right now.
 *
 * This used to read the seed's `metadata.inStock` demo flag, which no real
 * order or admin edit ever changed — so a product sold out in Medusa stayed
 * "in stock" on the storefront forever, and every product the workbook
 * importer created claimed to be sold out when it was not. It now defers to
 * isProductAvailable(), which reads the variants' live inventory.
 *
 * Listing pages rarely need to call this any more: lib/api.ts drops
 * unavailable products from the listing fetchers, so what arrives is already
 * buyable. It stays exported for the places that score or sort a product
 * rather than filter it (petRecommendations, breedProducts).
 */
export const getInStock = (product: Product): boolean =>
  isProductAvailable(product)

/**
 * The ids of every category the product is filed under, its ancestors
 * included — Medusa returns the whole chain, so a product in "Puppy Food"
 * carries "Dog Food" and "Dogs" as well.
 */
export const getCategoryIds = (product: Product): string[] =>
  (product.categories ?? []).map((c) => c.id)

const variantPrice = (v: ProductVariant): number | null => {
  const a = v.calculated_price?.calculated_amount ?? v.prices?.[0]?.amount
  return typeof a === "number" ? a : null
}

/** The variant cards, price sorting and the PDP default all use, so they agree (QA BUG-02/03). */
export const getCheapestVariant = (product: Product): ProductVariant | null => {
  let best: ProductVariant | null = null
  for (const v of product.variants ?? []) {
    const p = variantPrice(v)
    if (p !== null && (best === null || p < variantPrice(best)!)) best = v
  }
  return best ?? product.variants?.[0] ?? null
}

export const getCheapestPrice = (product: Product): number | null => {
  const v = getCheapestVariant(product)
  return v ? variantPrice(v) : null
}

/** MRP (list price before discount), read from the same metadata the backend's replace-workbook-catalogue.js stamps. Null when the product has no MRP or it isn't higher than the selling price. */
export const getMrp = (product: Product, variant?: ProductVariant | null): number | null => {
  const mrp = product.metadata?.mrp ?? variant?.metadata?.mrp ?? product.variants?.[0]?.metadata?.mrp
  const n = typeof mrp === "number" ? mrp : typeof mrp === "string" ? Number(mrp) : null
  return n && n > 0 ? n : null
}



