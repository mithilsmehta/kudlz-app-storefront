/**
 * Long-form product copy for the "About this product" section.
 *
 * The imported catalogue description is often a one-line stub, so a short one
 * is replaced by a neutral intro plus category care advice.
 *
 * Nothing here makes a product claim. Ingredients come only from the catalogue:
 * an invented ingredient list on pet food is an allergy and compliance risk
 * (QA BUG-001), so with no real list the Ingredients section is hidden.
 */

import type { ProductCategory } from "@/lib/productFacets"

export interface ProductDescriptionContent {
  /** "About this product" prose, with the feature list lifted out. */
  paragraphs: string[]
  /** The catalogue's own "Key Features" bullets, or empty. */
  features: string[]
  /** Category care advice for "How to serve it", or null with no category. */
  care: string | null
  /** The catalogue ingredient list, or null when there is none. */
  ingredients: string | null
}

/**
 * Below this many characters, a catalogue description is assumed to be an
 * importer-generated stub rather than written copy.
 */
const STUB_LENGTH = 120

/** The care-advice paragraph after the intro, per category. Strapi: Page Text "Shop pages", shop.product.serve-<category>, with {pet}. */
export const CATEGORY_COPY: Record<ProductCategory, (pet: string) => string> = {
  food: (pet) =>
    `Check the pack for whether it is a complete meal or a complementary food. Portion it to your ${pet}'s weight and activity level, introduce it over five to seven days alongside the current food, and keep fresh drinking water available at all times.`,
  treats: (pet) =>
    `Sized for training and everyday rewards rather than for feeding as a meal. Treats are best kept to a small share of your ${pet}'s daily intake, with the rest coming from their regular food.`,
  toys: (pet) =>
    `Made for supervised play. Check the toy over regularly and retire it once it starts to split or shed pieces: no toy is indestructible, and a damaged one is worth replacing early. Match the size to your ${pet} rather than choosing the largest option by default.`,
  "grooming-health": (pet) =>
    `Intended for routine at-home care between professional grooming visits. Introduce anything new gradually and stop use if you notice irritation. This is a grooming and care product, not a substitute for veterinary advice; talk to your vet about any persistent skin, coat or health concern in your ${pet}.`,
  "litter-habitat": () =>
    `Designed for daily use in a home litter tray or habitat. Scoop solids out daily, top up as the level drops, and change the tray out completely on a regular schedule; most cats are far fussier about a tray's cleanliness than about what is in it.`,
  accessories: (pet) =>
    `Made for everyday use rather than occasional outings. Measure your ${pet} before choosing a size: a good fit matters more than the size on the label, and anything worn should be checked periodically as they grow or their weight changes.`,
  fashion: (pet) =>
    `Measure your ${pet} against the size chart before ordering, since fit varies far more by breed and build here than with everyday gear. Fabric is best hand-washed or wiped clean, and outfits should be removed for unsupervised play, swimming or long stretches alone.`,
}

export const getProductDescription = ({
  name,
  category,
  petNoun = "pet",
  description,
  ingredients,
}: {
  name: string
  category?: ProductCategory | null
  /** "dog", "cat", or "pet" when the catalogue does not say. */
  petNoun?: string
  /** The catalogue's own description, used verbatim when it is real copy. */
  description?: string | null
  /** The catalogue ingredient list. */
  ingredients?: string | null
}): ProductDescriptionContent => {
  const real = description?.trim()
  const { prose, features } = splitFeatures(real ?? "")

  return {
    paragraphs:
      real && real.length >= STUB_LENGTH && prose.length
        ? prose
        : [`${name} is stocked by KUDLZ. Check the pack for full product details before use.`],
    features,
    care: category ? CATEGORY_COPY[category](petNoun) : null,
    ingredients: ingredients?.trim() || null,
  }
}

/** The catalogue's own highlight list ("Key Features:" + bullets), as opposed to any other bulleted list. */
const FEATURE_HEADING = /^(key features|key benefits|benefits):$/i
const BULLET = /^[•\-*]\s*/

/**
 * Lifts the first feature list out of a catalogue description, so it can be
 * shown on its own; everything else stays as prose, one paragraph per line.
 */
export const splitFeatures = (text: string): { prose: string[]; features: string[] } => {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  const start = lines.findIndex((l) => FEATURE_HEADING.test(l))
  if (start < 0) return { prose: lines, features: [] }

  let end = start + 1
  while (end < lines.length && BULLET.test(lines[end])) end++

  return {
    prose: [...lines.slice(0, start), ...lines.slice(end)],
    features: lines.slice(start + 1, end).map((l) => l.replace(BULLET, "")),
  }
}
