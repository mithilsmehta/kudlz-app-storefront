/**
 * Product tags -> what the shopper reads.
 *
 * The backend stores tags as `namespace:category:value` (see the backend's
 * lib/tags/vocabulary.ts), e.g. `kudl:pet:dog` + `kudl:type:nutrition`. A
 * shopper should read "Dog nutrition", not two slugs, so pet and type are
 * combined here rather than tagged per pair in the catalog.
 *
 * Brand tags are skipped: the product page already shows the brand. Tags from
 * the other storefront's namespace are skipped too.
 */

import type { Product } from "@/lib/api"
import { titleCase } from "@/lib/facetLabels"

const PET_LABELS: Record<string, string> = {
  dog: "Dog",
  cat: "Cat",
  bird: "Bird",
  "small-pet": "Small pet",
  reptile: "Reptile",
}

const TYPE_LABELS: Record<string, string> = {
  nutrition: "nutrition",
  fashion: "fashion",
}

const STYLE_LABELS: Record<string, string> = {
  everyday: "Everyday style",
  comfort: "Comfort and style",
}

/**
 * Tags worth a badge on the product card, in priority order — a card has room
 * for one. All are either computed from real data (velocity, lifecycle) or
 * set deliberately by the team (merch); none is decoration.
 */
const HIGHLIGHT_LABELS: [string, string][] = [
  ["shared:merch:buy-2-get-1", "Buy 2 Get 1 Free"],
  ["shared:velocity:bestseller", "Bestseller"],
  ["shared:velocity:trending", "Trending"],
  ["shared:merch:new-launch", "New launch"],
  ["shared:lifecycle:new-arrival", "New arrival"],
  ["shared:merch:featured", "Featured"],
  ["shared:merch:staff-pick", "Staff pick"],
  ["shared:merch:editors-choice", "Editor's choice"],
  ["shared:lifecycle:clearance", "Clearance"],
  ["shared:pricing:bulk-discount", "Bulk discount"],
]
const HIGHLIGHTS = new Map(HIGHLIGHT_LABELS)

const tagValues = (product: Product): string[] =>
  (product.tags ?? []).map((tag) => tag.value).filter(Boolean)

/** The one badge a product card shows, or null. */
export const getHighlightTag = (product: Product): string | null => {
  const values = new Set(tagValues(product))
  return HIGHLIGHT_LABELS.find(([tag]) => values.has(tag))?.[1] ?? null
}

const STAGE_LABELS: Record<string, Record<string, string>> = {
  baby: { dog: "Puppy", cat: "Kitten", default: "Baby" },
  young: { default: "Junior" },
  adult: { default: "Adult" },
  senior: { default: "Senior" },
}

const SIZE_LABELS: Record<string, string> = {
  toy: "Toy breed",
  small: "Small breed",
  medium: "Medium breed",
  large: "Large breed",
}

const DIET_LABELS: Record<string, string> = {
  veg: "Veg",
  "grain-free": "Grain free",
  "allergy-safe": "Allergy safe",
  prescription: "Prescription",
  raw: "Raw",
}

/**
 * Every readable tag label, most specific first: highlights, then what tells
 * one product from its neighbours (stage, size, diet, flavour, style), and the
 * broad "Dog nutrition"-style label last. A product card shows only the first
 * two, so this order is what makes cards in one row read differently.
 */
export const getProductTagLabels = (product: Product): string[] => {
  const values = tagValues(product)
  const valuesIn = (prefix: string) =>
    values
      .filter((value) => value.startsWith(`${prefix}:`))
      .map((value) => value.slice(prefix.length + 1))

  const pets = valuesIn("kudl:pet")
  const types = valuesIn("kudl:type")
  const labels: string[] = []

  for (const value of values) {
    const highlight = HIGHLIGHTS.get(value)
    if (highlight) labels.push(highlight)
  }

  // Puppy for a dog product, Kitten for a cat one; a dog-and-cat product
  // gets both.
  for (const stage of valuesIn("kudl:stage")) {
    const byPet = STAGE_LABELS[stage]
    if (!byPet) {
      labels.push(titleCase(stage))
      continue
    }
    const named = pets.map((pet) => byPet[pet]).filter(Boolean)
    labels.push(...(named.length ? named : [byPet.default]))
  }
  for (const size of valuesIn("kudl:size")) {
    labels.push(SIZE_LABELS[size] ?? titleCase(size))
  }
  for (const diet of valuesIn("kudl:diet")) {
    labels.push(DIET_LABELS[diet] ?? titleCase(diet))
  }
  for (const flavour of valuesIn("kudl:flavour")) {
    labels.push(titleCase(flavour))
  }
  for (const style of valuesIn("kudl:style")) {
    labels.push(STYLE_LABELS[style] ?? titleCase(style))
  }
  for (const value of valuesIn("kudl:trust")) {
    labels.push(titleCase(value))
  }

  // "Dog nutrition" when the product has a type; "Dog product" when it doesn't.
  for (const pet of pets) {
    const petLabel = PET_LABELS[pet] ?? titleCase(pet)
    if (types.length) {
      for (const type of types) {
        labels.push(`${petLabel} ${TYPE_LABELS[type] ?? type}`)
      }
    } else {
      labels.push(`${petLabel} product`)
    }
  }
  if (!pets.length) {
    for (const type of types) labels.push(titleCase(type))
  }

  for (const group of Object.keys(TAG_GROUPS)) {
    labels.push(...getTagValues(product, group).map(titleCase))
  }
  return [...new Set(labels)]
}

/** Public facets only; promo and merchandising tags never become shopper filters. */
export const TAG_GROUPS = {
  "life-stage": "Life Stage",
  form: "Food Form",
  diet: "Diet",
  protein: "Protein",
  health: "Health Needs",
  size: "Breed Size",
  pack: "Pack Type",
} as const
export type TagGroup = keyof typeof TAG_GROUPS

/** Merch tags are not sidebar facets, but /products?tags=shared:merch:<x> still filters by them. */
export const MERCH_TAG_GROUP = "shared:merch"

/** The products the automatic Buy 2 Get 1 promotion targets (backend seed-b2g1-promotion.ts). */
export const BUY_2_GET_1_TAG = "shared:merch:buy-2-get-1"

export const getTagValues = (product: Product, group: string): string[] => {
  const aliases: Record<string, string> = {
    species: "kudl:pet", "life-stage": "kudl:stage",
    size: "kudl:size", diet: "kudl:diet", protein: "kudl:flavour",
  }
  const direct = tagValues(product)
    .filter((value) => value.startsWith(`${group}:`))
    .map((value) => value.slice(group.length + 1))
  const legacy = aliases[group]
    ? tagValues(product).filter((value) => value.startsWith(`${aliases[group]}:`))
        .map((value) => value.slice(aliases[group].length + 1))
        .map((value) => {
          if (group === "diet" && value === "veg") return "vegetarian"
          if (group === "size") return ({ small: "mini", large: "maxi" } as Record<string, string>)[value] ?? value
          if (group === "life-stage" && value === "baby") {
            return getTagValues(product, "species").includes("cat") ? "kitten" : "puppy"
          }
          return value
        })
    : []
  return [...new Set([...direct, ...legacy])].filter(Boolean)
}

/** One stage and one diet/protein chip, beneath the artwork. */
export const getProductCardTags = (product: Product): string[] => {
  const stage = getTagValues(product, "life-stage")[0]
  const food = getTagValues(product, "diet")[0] ?? getTagValues(product, "protein")[0]
  return [stage, food].filter((value): value is string => !!value).map(titleCase)
}
