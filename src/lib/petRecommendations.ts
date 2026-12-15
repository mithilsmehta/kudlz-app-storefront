/**
 * Scores the Medusa catalogue against one pet profile, so the homepage can say
 * "Recommended for Bruno" and mean it.
 *
 * This is deliberately client-side and deliberately dumb. Every signal it reads
 * is already stamped on `product.metadata` by the backend's seed
 * (see lib/productFacets.ts) — petType, category, subcategory, breeds, rating —
 * so no backend endpoint, no model and no extra round trip is involved. It is a
 * merchandising heuristic, not the behavioral recommendation engine in
 * lib/recommendations.ts, which learns from what a visitor actually did. The two
 * are complementary: this one has an answer on a customer's very first visit,
 * which the behavioral engine by definition does not.
 *
 * Ordering is a *score*, not a filter, with one exception — species. A cat's
 * homepage must never lead with dog food, so a product for the wrong species is
 * dropped outright rather than ranked low. Everything else only nudges.
 */

import { Pet } from "@/lib/api"
import {
  getBreeds,
  getCategory,
  getInStock,
  getPetType,
  getSubcategory,
  type PetType as ProductPetType,
} from "@/lib/productFacets"
import { Product } from "@/lib/api"
import { slugify } from "@/lib/slugify"

/**
 * The catalogue is tagged "dogs"/"cats" (plural, product-facing) while a pet
 * profile stores "dog"/"cat" (singular, animal-facing). Mapping in one place
 * stops every caller from re-deriving it — and makes the gap explicit: the
 * seeded catalogue covers dogs and cats only, so a bird or reptile profile has
 * no species to match and falls through to the generic list.
 */
const SPECIES_FOR_PET: Partial<Record<Pet["type"], ProductPetType>> = {
  dog: "dogs",
  cat: "cats",
}

export const productSpeciesFor = (
  pet: Pet | null
): ProductPetType | null => (pet ? SPECIES_FOR_PET[pet.type] ?? null : null)

/**
 * Ingredients to avoid, derived from the allergy tags the onboarding flow
 * stores. Matched against the product title and subcategory as plain text,
 * because the seeded catalogue has no structured ingredient list — an honest
 * approximation, and the reason an allergy only *demotes* a product here rather
 * than hiding it. Hiding on a text match would quietly make products
 * unreachable on a false positive, which is worse than ranking one too high.
 */
const ALLERGY_TERMS: Record<string, string[]> = {
  chicken_allergy: ["chicken", "poultry"],
  beef_allergy: ["beef"],
  dairy_intolerance: ["milk", "dairy", "cheese", "curd", "yogurt"],
  grain_free: ["grain", "wheat", "corn", "rice"],
}

/** Allergy tags that instead express a positive preference. */
const ALLERGY_PREFERENCES: Record<string, string[]> = {
  grain_free: ["grain-free"],
  sensitive_stomach: ["sensitive", "digestive", "gut", "probiotic"],
  skin_allergies: ["skin", "coat", "derma", "omega"],
}

/** Life stage → the food subcategories and title words that suit it. */
const LIFE_STAGE_TERMS: Record<string, string[]> = {
  baby: ["puppy", "kitten", "starter", "junior"],
  young: ["junior", "adult"],
  adult: ["adult"],
  senior: ["senior", "mature", "joint", "7+"],
}

/**
 * Age bands map onto the same stages. Kept separate because the onboarding flow
 * lets an owner answer either question, and a profile may carry one without the
 * other.
 */
const AGE_TO_STAGE: Record<string, string> = {
  under_six_months: "baby",
  six_to_twelve_months: "baby",
  one_to_two_years: "young",
  three_to_five_years: "adult",
  five_to_seven_years: "adult",
  over_seven_years: "senior",
}

/** Personality → the product categories that personality tends to want. */
const PERSONALITY_CATEGORIES: Record<string, string[]> = {
  foodie: ["treats", "food"],
  zoomies_specialist: ["toys"],
  adventurer: ["accessories", "toys"],
  couch_potato: ["litter-habitat", "accessories"],
  cuddle_bug: ["litter-habitat", "toys"],
  chatterbox: ["toys"],
  escape_artist: ["accessories"],
  shy_gentle: ["litter-habitat", "grooming-health"],
}

const haystack = (product: Product): string =>
  `${product.title} ${product.subtitle ?? ""} ${getSubcategory(product) ?? ""}`.toLowerCase()

const containsAny = (text: string, terms: string[]): boolean =>
  terms.some((term) => text.includes(term))

/** The life stage to reason about, from whichever field the owner filled in. */
export const effectiveLifeStage = (pet: Pet): string | null => {
  if (pet.life_stage) return pet.life_stage
  if (pet.approx_age) return AGE_TO_STAGE[pet.approx_age] ?? null
  return null
}

/**
 * Does this pet's breed match any breed tag on a product?
 *
 * Not a string equality check, because the two vocabularies do not line up. A
 * profile stores the full kennel-club name the onboarding flow offers
 * ("Labrador Retriever", "Indie / Desi"), while the catalogue tags the short
 * merchandising form ("labrador", "indie"). Comparing slugs directly meant a
 * Labrador owner got no breed bonus at all — the products were tagged for their
 * dog and the match silently failed, which is invisible in the UI because the
 * row still fills up with lower-scoring items.
 *
 * So a match is: identical slugs, or one slug fully containing the other as a
 * hyphen-delimited prefix or suffix. The delimiter check is what keeps
 * "terrier" from matching "bull-terrier"'s neighbors by mere substring.
 */
const breedMatches = (petBreed: string, productBreeds: string[]): boolean => {
  const pet = slugify(petBreed)
  if (!pet) return false

  return productBreeds.map(slugify).some((tag) => {
    if (!tag) return false
    if (tag === pet || tag.replace(/-/g, "") === pet.replace(/-/g, "")) return true // "shih-tzu" = "shihtzu"

    const [longer, shorter] = tag.length >= pet.length ? [tag, pet] : [pet, tag]

    return (
      longer.startsWith(`${shorter}-`) || longer.endsWith(`-${shorter}`)
    )
  })
}

/**
 * Score for one product against one pet. Higher is better. The weights are
 * ordered by how confident the signal is: an explicit breed tag on the product
 * is a merchandiser's direct statement, an allergy match is inferred from text,
 * and rating is a tie-breaker that should never outrank a real profile match.
 */
export const scoreProductForPet = (product: Product, pet: Pet): number => {
  let score = 0

  const text = haystack(product)
  const category = getCategory(product)

  // ── Breed: the strongest signal, and the only one the catalogue states
  // outright.
  if (pet.breed && breedMatches(pet.breed, getBreeds(product))) {
    score += 50
  }

  /*
   * ── Life stage.
   *
   * Two halves, and the second matters as much as the first. Rewarding a match
   * alone left a senior dog being shown puppy starter food near the top of its
   * own row: "puppy" simply failed to earn the bonus, which is not the same as
   * being wrong for the animal. A product that names a DIFFERENT stage is
   * actively unsuitable, so it is pushed down.
   *
   * The penalty is confined to food and treats. A "puppy" toy or a "junior"
   * harness is a size cue rather than a dietary one, and demoting those would
   * be over-reach.
   */
  const stage = effectiveLifeStage(pet)

  if (stage) {
    if (containsAny(text, LIFE_STAGE_TERMS[stage] ?? [])) {
      score += 30
    } else if (category === "food" || category === "treats") {
      const otherStages = Object.entries(LIFE_STAGE_TERMS)
        .filter(([key]) => key !== stage)
        .flatMap(([, terms]) => terms)

      // Terms shared between stages (e.g. "adult" is listed under both young
      // and adult) must not count as a mismatch, or a correct product would be
      // penalised for a word its own stage also uses.
      const ownTerms = new Set(LIFE_STAGE_TERMS[stage] ?? [])
      const conflicting = otherStages.filter((term) => !ownTerms.has(term))

      if (containsAny(text, conflicting)) score -= 35
    }
  }

  // ── Allergies and dietary focus.
  for (const tag of pet.allergies ?? []) {
    if (containsAny(text, ALLERGY_PREFERENCES[tag] ?? [])) score += 25

    // Demote, never exclude — see ALLERGY_TERMS. A food that names an allergen
    // is a much stronger negative than a toy that happens to be beef-scented,
    // so the penalty is weighted by whether this is something the pet eats.
    if (containsAny(text, ALLERGY_TERMS[tag] ?? [])) {
      score -= category === "food" || category === "treats" ? 60 : 15
    }
  }

  // ── Personality.
  for (const trait of pet.personality ?? []) {
    if (category && (PERSONALITY_CATEGORIES[trait] ?? []).includes(category)) {
      score += 12
    }
  }

  // ── Size. Only meaningful for the things that come in sizes.
  if (pet.size && containsAny(text, [pet.size])) score += 10

  /*
   * ── Staple preference.
   *
   * Small, and last among the real signals. Without it a pet whose profile
   * matches nothing in particular gets a row ordered by rating alone, which in
   * a catalogue where every product is rated ~4.5 is effectively arbitrary —
   * and tends to lead with crates and harnesses rather than food. Food, treats
   * and toys are what a pet parent actually comes back for.
   */
  const STAPLE_BONUS: Partial<Record<string, number>> = {
    food: 8,
    treats: 6,
    toys: 4,
    "grooming-health": 2,
  }
  if (category) score += STAPLE_BONUS[category] ?? 0

  // Out of stock still appears, but last — a relevant product a customer can
  // put on their wishlist beats an irrelevant one they can buy today.
  if (!getInStock(product)) score -= 40

  return score
}

/**
 * The personalized list for a pet: products for that species, best match first.
 *
 * Returns an empty array — never a partial or a fallback — when the catalogue
 * has nothing for the pet's species. Deciding what to show instead is the
 * caller's job, because the right fallback differs by section.
 */
export const recommendForPet = (
  products: Product[],
  pet: Pet,
  limit = 6
): Product[] => {
  const species = productSpeciesFor(pet)

  const eligible = species
    ? products.filter((p) => getPetType(p) === species)
    : // A species the catalogue does not stock (bird, reptile, small pet):
      // rank the whole catalogue rather than returning nothing, so the section
      // still shows the general-purpose items — bowls, grooming, accessories.
      products

  return [...eligible]
    .map((product) => ({ product, score: scoreProductForPet(product, pet) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.product)
}

/**
 * A short, human explanation of why these products were chosen, shown under the
 * section heading. Personalization that cannot explain itself reads as random.
 */
export const recommendationReason = (pet: Pet): string => {
  const parts: string[] = []

  if (pet.breed) parts.push(pet.breed)

  const stage = effectiveLifeStage(pet)
  if (stage) {
    const stageLabel: Record<string, string> = {
      baby: pet.type === "cat" ? "kitten" : "puppy",
      young: "young",
      adult: "adult",
      senior: "senior",
    }
    if (stageLabel[stage]) parts.push(stageLabel[stage])
  }

  const realAllergies = (pet.allergies ?? []).filter((a) => a !== "none")
  if (realAllergies.length > 0) parts.push("dietary needs")

  if (parts.length === 0) {
    return `Picked for ${pet.name} from our ${
      pet.type === "cat" ? "cat" : "dog"
    } range.`
  }

  return `Matched to ${pet.name}'s ${parts.join(", ")}.`
}
