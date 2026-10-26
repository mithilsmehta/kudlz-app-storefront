/**
 * Shop by Need's data layer.
 *
 * ── WHAT CHANGED ──────────────────────────────────────────────────────────
 *
 * This file used to export NEED_PRODUCTS: the hardcoded DOG_PRODUCTS and
 * CAT_PRODUCTS demo arrays merged together, with invented SKUs, invented MRPs
 * and discounts, and invented ratings and review counts. The page ran entirely
 * on that. It now runs on the live Medusa catalogue instead — the same move the
 * Dog and Cat department pages already made (see components/pet/PetCategoryPage.tsx)
 * — so every price, brand, category and count on the page is the real one and
 * changes when the catalogue does.
 *
 * What stayed is the taxonomy: the 12 standard "needs" a shopper picks from.
 * What replaced the per-SKU need map is `needsForProduct`, which derives a
 * product's needs from the text and metadata it actually carries.
 *
 * ── WHY DERIVATION, AND WHAT IT COSTS ─────────────────────────────────────
 *
 * Live products carry brand / category / subcategory / petType / breeds /
 * rating / reviewCount on `metadata` (see lib/productFacets.ts), but nothing
 * that says "this answers hairball control". Until the catalogue grows such a
 * field, the honest option is to read the signal that is there — the product
 * title, subtitle, description and subcategory — against the phrase rules
 * below.
 *
 * The consequence is that a need the catalogue has no products for returns
 * zero, and the picker hides it rather than offering a tile that leads to an
 * empty grid. That is the same rule the category pages apply to their category
 * pills, and it is deliberate: a shorter, true row beats a complete, false one.
 */

import { Product } from "@/lib/api"
import { getPetTypes, getSubcategory } from "@/lib/productFacets"

export type Need =
  | "weight-management"
  | "sensitive-skin-coat"
  | "digestive-care"
  | "joint-care"
  | "hairball-control"
  | "growth"
  | "urinary-health"
  | "fussy-eaters"
  | "grain-free-allergy"
  | "odour-clean-up"
  | "training-rewards"
  | "senior-vitality"

export interface NeedInfo {
  id: Need
  label: string
  description: string
}

export const NEEDS: NeedInfo[] = [
  { id: "weight-management", label: "Weight management", description: "Healthy weight support for growing and adult pets." },
  { id: "sensitive-skin-coat", label: "Sensitive skin & coat", description: "Support itchy, dry or sensitive skin and a healthier coat." },
  { id: "digestive-care", label: "Digestive care", description: "Gentle nutrition for sensitive stomachs and digestion." },
  { id: "joint-care", label: "Joint care", description: "Daily support for mobility, joints and active pets." },
  { id: "hairball-control", label: "Hairball control", description: "Help reduce hairball formation and support digestion." },
  { id: "growth", label: "Growth", description: "Nutrition designed for healthy development." },
  { id: "urinary-health", label: "Urinary health", description: "Everyday nutrition supporting urinary wellness." },
  { id: "fussy-eaters", label: "Fussy eaters", description: "Tasty options for pets that turn down ordinary meals." },
  { id: "grain-free-allergy", label: "Grain-free & allergy", description: "Options for pets with specific ingredient sensitivities." },
  { id: "odour-clean-up", label: "Odour & clean-up", description: "Make everyday pet clean-up easier and fresher." },
  { id: "training-rewards", label: "Training rewards", description: "Small, rewarding treats for training and positive habits." },
  { id: "senior-vitality", label: "Senior vitality", description: "Support mobility, energy and wellness as pets age." },
]

export const NEED_LABEL: Record<Need, string> = Object.fromEntries(
  NEEDS.map((n) => [n.id, n.label])
) as Record<Need, string>

export type Species = "dog" | "cat"

// ---------------------------------------------------------------------------
// NEED DERIVATION
// ---------------------------------------------------------------------------

/**
 * Phrases that identify each need, plus the subcategory slugs that imply it
 * outright.
 *
 * Phrases are matched on word boundaries, not as bare substrings, which is
 * load-bearing: "light" as a substring matches "Dentalight" and would file a
 * dental chew under weight management.
 */
const NEED_RULES: Record<Need, { phrases: string[]; subcategories?: string[] }> = {
  "weight-management": {
    phrases: ["weight", "light", "low fat", "sterilised", "sterilized", "neutered", "slim"],
  },
  "sensitive-skin-coat": {
    phrases: ["skin", "coat", "derma", "dermacomfort", "shampoo", "conditioner", "shiny", "salmon oil", "omega", "itch"],
    subcategories: ["shampoos-conditioners", "tick-flea-solutions"],
  },
  "digestive-care": {
    phrases: ["digestive", "digestion", "gastro", "gastrointestinal", "sensitive stomach", "probiotic", "prebiotic", "fibre", "fiber", "gut health"],
  },
  "joint-care": {
    phrases: ["joint", "joints", "mobility", "glucosamine", "chondroitin", "arthritis", "hip and joint"],
  },
  "hairball-control": {
    phrases: ["hairball", "hairballs", "hair ball", "indoor cat"],
  },
  growth: {
    phrases: ["puppy", "kitten", "junior", "starter", "babydog", "baby dog", "growth", "mother and babydog"],
    subcategories: ["puppy-food", "kitten-food"],
  },
  "urinary-health": {
    phrases: ["urinary", "renal", "kidney", "bladder", "struvite"],
  },
  "fussy-eaters": {
    phrases: ["gravy", "creamy", "jelly", "chunks in gravy", "topper", "appetite", "fussy", "picky", "lickable"],
    subcategories: ["wet-food", "creamy-treats"],
  },
  "grain-free-allergy": {
    phrases: ["grain free", "grain-free", "grainfree", "hypoallergenic", "limited ingredient", "allergy"],
  },
  "odour-clean-up": {
    phrases: ["litter", "wipes", "wipe", "deodorant", "deodoriser", "deodorizer", "odour", "odor", "training pad", "pee pad", "diaper", "poop", "waste"],
    subcategories: ["litter", "scented-litter", "unscented-litter", "flushable-litter", "diapers-training-pads", "towels-wipes", "cleaning-waste-disposal", "cleaning-deodorizers"],
  },
  "training-rewards": {
    phrases: ["training treat", "training reward", "training"],
    subcategories: ["training-treats", "biscuits-cookies"],
  },
  "senior-vitality": {
    phrases: ["senior", "mature", "ageing", "aging", "5+ years", "7+ years", "8+ years", "years of age"],
  },
}

/** Compiled once — one word-boundary alternation per need. */
const NEED_PATTERNS = new Map<Need, RegExp>(
  (Object.keys(NEED_RULES) as Need[]).map((need) => [
    need,
    new RegExp(
      `\\b(${NEED_RULES[need].phrases
        .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|")})\\b`,
      "i"
    ),
  ])
)

/** Everything on a product worth matching a need phrase against, lowercased. */
const haystack = (product: Product): string =>
  [
    product.title,
    product.subtitle,
    product.description,
    getSubcategory(product),
    typeof product.metadata?.csvCategory === "string" ? product.metadata.csvCategory : null,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()

/** Which of the 12 standard needs this live product answers. May be empty. */
export const needsForProduct = (product: Product): Need[] => {
  const text = haystack(product)
  const subcategory = getSubcategory(product)

  return (Object.keys(NEED_RULES) as Need[]).filter((need) => {
    const rule = NEED_RULES[need]
    if (subcategory && rule.subcategories?.includes(subcategory)) return true
    return NEED_PATTERNS.get(need)!.test(text)
  })
}

/**
 * The species facet. `metadata.petType` is "dogs"/"cats" (and is an array for
 * the products that are genuinely for both), while this page's filter is
 * singular "dog"/"cat" — so a dogs-and-cats product answers to either.
 */
export const speciesForProduct = (product: Product): Species[] =>
  getPetTypes(product).map((p) => (p === "dogs" ? "dog" : "cat"))

// ---------------------------------------------------------------------------
// LIFE STAGE
// ---------------------------------------------------------------------------

/** Species-appropriate life stages, in display order. "All pets" shows every stage. */
export const LIFE_STAGES_BY_SPECIES: Record<"all" | Species, string[]> = {
  all: ["Puppy / Kitten", "Adult", "Senior"],
  dog: ["Puppy", "Adult", "Senior"],
  cat: ["Kitten", "Adult", "Senior"],
}

const STAGE_PATTERNS: { stage: string; pattern: RegExp }[] = [
  { stage: "Senior", pattern: /\b(senior|mature|ageing|aging|5\+ years|7\+ years|8\+ years|years of age)\b/i },
  { stage: "Kitten", pattern: /\bkitten\b/i },
  { stage: "Puppy", pattern: /\b(puppy|junior|starter|babydog|baby dog)\b/i },
  { stage: "Adult", pattern: /\badult\b/i },
]

/**
 * The product's life stage, or null when it names none — a collar or a litter
 * tray is not a puppy or a senior product, and pretending otherwise would put
 * it under whichever stage happened to be guessed.
 *
 * Senior is tested before Adult because "Royal Canin Mini Adult Dog Dry Food
 * with 8+ Years of age" is both, and the older-pet claim is the specific one.
 */
export const lifeStageForProduct = (product: Product): string | null => {
  const text = haystack(product)
  return STAGE_PATTERNS.find(({ pattern }) => pattern.test(text))?.stage ?? null
}

/** "Puppy / Kitten" (shown only under "All pets") matches either real stage value. */
export const stageMatches = (productStage: string | null, selectedStage: string): boolean => {
  if (!productStage) return false
  if (selectedStage === "Puppy / Kitten") return productStage === "Puppy" || productStage === "Kitten"
  return productStage === selectedStage
}
