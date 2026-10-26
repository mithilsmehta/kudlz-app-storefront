import type { Product } from "@/lib/api"
import type { Brand, BrandCategory, PetKind } from "@/lib/brands"
import { getBrand, getCategory, getPetTypes } from "@/lib/productFacets"

/** Space-padded lower-case words, so "Bio-Groom" = "bio groom" and "&" = "and". */
const words = (text: string) =>
  ` ${text.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim()} `

/**
 * A brand name's slug, built from the same words the matcher compares — so two
 * spellings share a slug exactly when they match the same products.
 */
export const brandSlug = (name: string) => words(name).trim().replace(/ /g, "-")

/**
 * Which brand a product belongs to, out of the given brands.
 *
 * The catalogue's `metadata.brand` decides when it is set; products imported
 * without it fall back to the title. Either way the brand name has to appear as
 * whole words — so "Carno" does not claim a "Carnobite" product — and when
 * several brands fit, the longest name wins, so a product tagged "Kudlz" is
 * never counted under "Kudlz Combo". Each product belongs to one brand at most.
 *
 * Shared by the Shop by Brand index (counts), the brand page (listing) and the
 * homepage spotlight, so the number on a tile is always the number of products
 * behind it.
 */
export function brandMatcher<B extends Pick<Brand, "name" | "catalogueNames">>(brands: B[]): (product: Product) => B | undefined {
  // Longest first, so the first brand that fits is the most specific one.
  const keyed = brands
    .flatMap((brand) => (brand.catalogueNames ?? [brand.name]).map((name) => ({ brand, key: words(name) })))
    .filter(({ key }) => key.trim())
    .sort((a, b) => b.key.length - a.key.length)

  return (product) => {
    const text = words(getBrand(product) ?? product.title ?? "")
    return keyed.find(({ key }) => text.includes(key))?.brand
  }
}

/** Each brand's products, keyed by slug. */
export function groupByBrand(brands: Brand[], products: Product[]): Record<string, Product[]> {
  const match = brandMatcher(brands)
  const out: Record<string, Product[]> = Object.fromEntries(brands.map((b) => [b.slug, []]))
  for (const product of products) {
    const brand = match(product)
    if (brand) out[brand.slug].push(product)
  }
  return out
}

/** The catalogue's coarse `metadata.category` mapped onto the brand filter chips. */
const CATEGORY_TO_BRAND: Partial<Record<string, BrandCategory>> = {
  food: "food",
  treats: "treats",
  toys: "toys",
  "grooming-health": "grooming",
  "litter-habitat": "hygiene",
}

export type BrandStats = {
  /** Products listed online for this brand right now. */
  count: number
  pets: PetKind[]
  categories: BrandCategory[]
}

/**
 * Live per-brand facts from the catalogue: how many products, and which pets
 * and categories they actually cover. Merged with the registry's own `pets` /
 * `categories`, so a brand's filter chips work as soon as its products are
 * listed, without anyone editing lib/brands.ts.
 */
export function brandStats(
  brands: Brand[],
  bySlug: Record<string, Product[]>,
): Record<string, BrandStats> {
  const out: Record<string, BrandStats> = {}

  for (const brand of brands) {
    const pets = new Set<PetKind>(brand.pets)
    const categories = new Set<BrandCategory>(brand.categories)
    const own = bySlug[brand.slug] ?? []

    for (const product of own) {
      for (const pet of getPetTypes(product)) pets.add(pet === "dogs" ? "dog" : "cat")
      const category = CATEGORY_TO_BRAND[getCategory(product) ?? ""]
      if (category) categories.add(category)
    }

    out[brand.slug] = { count: own.length, pets: [...pets], categories: [...categories] }
  }

  return out
}
