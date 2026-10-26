/**
 * ============================================================
 * KUDLZ — BREED PRODUCT MATCHING
 * ============================================================
 *
 * Turns the live Medusa catalogue into the rails a breed page renders.
 *
 * WHY THIS IS TIERED
 *
 * Only 33 of the 404 products in the catalogue carry a real breed tag, and
 * they are concentrated in Royal Canin's breed-specific food lines. Matching
 * strictly on `metadata.breeds` would leave most breed pages empty, and
 * matching loosely would put a generic bag of kibble under a heading that
 * claims it was made for your Golden Retriever. Neither is acceptable.
 *
 * So every product arrives with the REASON it was picked, and the UI prints
 * that reason:
 *
 *   tier "breed"   the catalogue tags this product for this breed, or the
 *                  product title names the breed     -> "Made for <breed>"
 *   tier "size"    tagged for this breed's size class (maxi / mini / ...)
 *                  and the right species             -> "Suited to <size> breeds"
 *   tier "popular" right species and right category, in stock first
 *                                                    -> "More <category> for <species>"
 *
 * A shopper is never told a product is breed-specific when it is not, and a
 * breed with no tagged products still gets a useful page instead of a dead end.
 *
 * Everything here is a pure function over products the caller already fetched.
 * No new endpoint, no extra round trip — the breed page fetches the catalogue
 * once and builds every rail from it.
 */

import { Product } from "@/lib/api"
import {
  getBreeds,
  getCategory,
  getInStock,
  getPetTypes,
  getSubcategory,
  type PetType,
} from "@/lib/productFacets"
import {
  BreedProfile,
  BreedSectionKey,
  BreedSize,
  SIZE_TAGS,
  getBreedProfile,
} from "@/lib/breeds"

export type MatchTier = "breed" | "size" | "popular"

export interface BreedMatch {
  product: Product
  tier: MatchTier
}

export interface BreedRail {
  key: BreedSectionKey
  label: string
  /** Rail subtitle, written from what actually ended up in the rail. */
  blurb: string
  matches: BreedMatch[]
  /** True when at least one product is genuinely tagged for this breed. */
  hasBreedSpecific: boolean
}

/** Max products per rail. Four fills one desktop row, two rows on mobile. */
const RAIL_SIZE = 8

/** Below this a rail is topped up from the next tier down rather than shown half-empty. */
const RAIL_MIN = 4

const SIZE_LABEL: Record<BreedSize, string> = {
  small: "small",
  medium: "medium",
  large: "large",
}

/* ============================================================
   SECTION DEFINITIONS
   ============================================================

   Which catalogue rows belong under which heading on a breed page.

   `category` values are the coarse enum the backend seed stamps (see
   lib/productFacets.ts). Supplements and grooming share the catalogue's
   single `grooming-health` category, so they are split on subcategory and
   title keywords rather than category alone.
*/

interface SectionDef {
  key: BreedSectionKey
  label: string
  matches: (product: Product) => boolean
}

const SUPPLEMENT_WORDS = [
  "supplement",
  "multivitamin",
  "vitamin",
  "joint",
  "glucosamine",
  "omega",
  "probiotic",
  "calcium",
  "tonic",
  "syrup",
]

const titleOf = (p: Product) => (p.title ?? "").toLowerCase()

const looksLikeSupplement = (p: Product): boolean => {
  const sub = getSubcategory(p) ?? ""
  if (sub.includes("supplement")) return true
  const title = titleOf(p)
  return SUPPLEMENT_WORDS.some((w) => title.includes(w))
}

export const SECTION_DEFS: SectionDef[] = [
  {
    key: "food",
    label: "Food",
    matches: (p) => getCategory(p) === "food",
  },
  {
    key: "treats",
    label: "Treats & chews",
    matches: (p) => getCategory(p) === "treats",
  },
  {
    key: "supplements",
    label: "Supplements & health",
    matches: (p) => getCategory(p) === "grooming-health" && looksLikeSupplement(p),
  },
  {
    key: "grooming",
    label: "Grooming & hygiene",
    matches: (p) => getCategory(p) === "grooming-health" && !looksLikeSupplement(p),
  },
  {
    key: "toys",
    label: "Toys & enrichment",
    matches: (p) => getCategory(p) === "toys",
  },
  {
    key: "accessories",
    label: "Everyday essentials",
    matches: (p) => {
      const c = getCategory(p)
      return c === "accessories" || c === "litter-habitat"
    },
  },
  {
    key: "fashion",
    label: "Clothing & style",
    matches: (p) => getCategory(p) === "fashion",
  },
]

const sectionDef = (key: BreedSectionKey): SectionDef | undefined =>
  SECTION_DEFS.find((s) => s.key === key)

/* ============================================================
   TIER PREDICATES
   ============================================================ */

const petTypeFor = (breed: BreedProfile): PetType =>
  breed.species === "dog" ? "dogs" : "cats"

/** Right species — the one hard filter. A cat page must never show dog food. */
export const isForSpecies = (product: Product, breed: BreedProfile): boolean => {
  const types = getPetTypes(product)
  // An untagged product is not assumed to be for this species: with a
  // dogs-and-cats catalogue that assumption puts dog food on cat pages.
  return types.includes(petTypeFor(breed))
}

/**
 * Tier 1 — the catalogue says this product is for this breed.
 *
 * Two signals, because the catalogue carries both: the `breeds` metadata the
 * backfill stamps, and the breed name inside the product title (Royal Canin's
 * breed lines name the breed, and some rows lost their tag in import — the
 * misspelled "Golden Retriver" rows are exactly why `keywords` carries the
 * catalogue's spelling as well as the correct one).
 */
export const isBreedSpecific = (product: Product, breed: BreedProfile): boolean => {
  const tagged = getBreeds(product)
  if (tagged.some((t) => breed.matchTags.includes(t))) return true

  const title = titleOf(product)
  return breed.keywords.some((k) => title.includes(k))
}

/** Tier 2 — tagged for this breed's size class, for the right species. */
export const isSizeMatch = (product: Product, breed: BreedProfile): boolean => {
  const tagged = getBreeds(product)
  const sizeTags = SIZE_TAGS[breed.sizeClass]
  return tagged.some((t) => sizeTags.includes(t))
}

/* ============================================================
   RANKING
   ============================================================ */

const byMerit = (a: Product, b: Product): number => {
  // In stock first. No rating tie-breaker: the catalogue has no real
  // per-product ratings to rank by.
  return Number(getInStock(b)) - Number(getInStock(a))
}

/**
 * Brand affinity, applied only inside the "popular" tier.
 *
 * A breed's `brands` list is the brands the catalogue actually stocks for it,
 * so this nudges a rail towards recognisable names without ever claiming a
 * product is breed-specific. It is a tie-break on merit, not a filter.
 */
const brandBoost = (product: Product, breed: BreedProfile): number => {
  const brand = (product.metadata?.brand as string | undefined) ?? ""
  return breed.brands.includes(brand) ? 1 : 0
}

/* ============================================================
   RAIL BUILDER
   ============================================================ */

const blurbFor = (
  breed: BreedProfile,
  matches: BreedMatch[],
  label: string
): string => {
  const hasBreed = matches.some((m) => m.tier === "breed")
  const hasSize = matches.some((m) => m.tier === "size")

  if (hasBreed && matches.every((m) => m.tier === "breed")) {
    return `Formulated and sold specifically for the ${breed.name}.`
  }
  if (hasBreed) {
    return `${breed.name}-specific picks first, then ${SIZE_LABEL[breed.sizeClass]}-breed and everyday ${label.toLowerCase()} for ${breed.species === "dog" ? "dogs" : "cats"} like yours.`
  }
  if (hasSize) {
    return `No ${breed.name}-specific ${label.toLowerCase()} in stock yet; these are made for ${SIZE_LABEL[breed.sizeClass]} breeds of a similar build.`
  }
  return `Everyday ${label.toLowerCase()} for ${breed.species === "dog" ? "dogs" : "cats"}. Nothing here is breed-specific.`
}

/**
 * Builds one rail per section the breed declares, dropping any that would be
 * empty. A section is filled from tier 1, topped up from tier 2 and then
 * tier 3 only if it is still thinner than RAIL_MIN, so a breed with real
 * breed-specific stock never has it diluted by generic products.
 */
export const buildBreedRails = (
  breed: BreedProfile,
  products: Product[]
): BreedRail[] => {
  const forSpecies = products.filter((p) => isForSpecies(p, breed))

  return breed.sections
    .map((key): BreedRail | null => {
      const def = sectionDef(key)
      if (!def) return null

      const pool = forSpecies.filter((p) => def.matches(p))
      if (pool.length === 0) return null

      const seen = new Set<string>()
      const take = (candidates: Product[], tier: MatchTier): BreedMatch[] =>
        candidates
          .filter((p) => !seen.has(p.id))
          .map((p) => {
            seen.add(p.id)
            return { product: p, tier }
          })

      const breedTier = take(
        pool.filter((p) => isBreedSpecific(p, breed)).sort(byMerit),
        "breed"
      )

      const matches: BreedMatch[] = [...breedTier]

      if (matches.length < RAIL_MIN) {
        matches.push(
          ...take(
            pool.filter((p) => isSizeMatch(p, breed)).sort(byMerit),
            "size"
          )
        )
      }

      if (matches.length < RAIL_MIN) {
        matches.push(
          ...take(
            [...pool].sort(
              (a, b) =>
                brandBoost(b, breed) - brandBoost(a, breed) || byMerit(a, b)
            ),
            "popular"
          )
        )
      }

      const trimmed = matches.slice(0, RAIL_SIZE)
      if (trimmed.length === 0) return null

      return {
        key,
        label: def.label,
        blurb: blurbFor(breed, trimmed, def.label),
        matches: trimmed,
        hasBreedSpecific: trimmed.some((m) => m.tier === "breed"),
      }
    })
    .filter((rail): rail is BreedRail => rail !== null)
}

/** Every genuinely breed-tagged product, for the "made for this breed" count in the hero. */
export const breedSpecificCount = (
  breed: BreedProfile,
  products: Product[]
): number =>
  products.filter((p) => isForSpecies(p, breed) && isBreedSpecific(p, breed)).length

/**
 * The /products URL a breed's "View all" CTA points at.
 *
 * Dogs deep-link into the breed filter, which is the filter the sidebar
 * actually offers. Cats have no breed facet in the catalogue, so a cat breed
 * links to the species listing rather than to a filter that would return
 * nothing.
 */
export const breedListingHref = (breed: BreedProfile): string =>
  breed.species === "dog"
    ? `/products?pet=dogs&breed=${breed.slug}`
    : `/products?pet=cats`

/**
 * Does this product belong to the breed identified by a filter slug?
 *
 * Used by the /products breed facet. Going through the registry rather than
 * comparing the slug to `metadata.breeds` directly is the whole fix for the
 * Labrador facet: the checkbox says `labrador`, the catalogue says
 * `labrador-retriever`, and only the registry knows those are the same dog.
 */
export const matchesBreedSlug = (product: Product, slug: string): boolean => {
  const breed = getBreedProfile(slug)
  if (!breed) {
    // Unknown slug (a hand-edited URL, or a breed removed from the registry):
    // fall back to the literal tag comparison this used to do.
    return getBreeds(product).includes(slug)
  }
  return isBreedSpecific(product, breed)
}
