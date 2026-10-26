/**
 * ============================================================
 * DOGS / CATS STORE — CONTENT
 * ============================================================
 *
 * Everything EDITORIAL the /dog and /cat pages show, resolved to one plain,
 * serialisable object on the server. The UI in components/pet-department reads
 * this and nothing else for its copy, so the components carry layout only and
 * the two pets differ purely in the data handed to them.
 *
 * WHERE EACH PIECE COMES FROM
 *
 *   hero, need wording, breeds,        the Dogs / Cats Page single type
 *   collections, brands, expert note   (lib/strapi getPetDepartment)
 *
 *   life-stage copy, care guides       the Kudlz & Care page (getLearnPage) —
 *                                      read from there rather than re-entered
 *                                      on the Dogs/Cats entries, so a stage's
 *                                      description is written once and the
 *                                      shop and the care hub cannot disagree
 *
 *   breeds, stages, lead collection    shared with the mega menu — lib/petMenu
 *
 *   every other fallback               the built-in content below, or the
 *                                      registries the rest of the site already
 *                                      uses (lib/breeds, lib/kudlzCareContent)
 *
 * What is NOT here: products, counts, categories, brands-in-stock. Those are
 * the live catalogue's, derived in the page from Medusa — an editor can choose
 * which need to offer, never how many products answer it.
 */

import { NEEDS, type Need } from "@/lib/needProducts"
import { LIFE_STAGES, QUESTION_TOPICS } from "@/lib/kudlzCareContent"
import {
  FALLBACK_LEAD_COLLECTION,
  menuStages,
  resolveBreeds,
  type DepartmentBreed,
  type DepartmentPet,
} from "@/lib/petMenu"
import type {
  StrapiExpertNote,
  StrapiLearnPage,
  StrapiPetDepartment,
  StrapiPromoCard,
} from "@/lib/strapi"

export type { DepartmentBreed, DepartmentPet }

export interface DepartmentStage {
  id: string
  label: string
  ageRange: string
  description?: string
  focusAreas: string[]
  imageUrl?: string
  /** The care guide for this stage on Kudlz & Care. */
  careHref?: string
  /** The products for this stage. Title-matched, so it stays honest as the catalogue changes. */
  shopHref: string
  /** Word matched against product titles to count the stage's products. */
  keyword: string
}

export interface DepartmentNeed {
  id: Need
  label: string
  description?: string
}

export interface DepartmentGuide {
  title: string
  description?: string
  imageUrl?: string
  href: string
  readingTime?: string
}

export interface DepartmentContent {
  pet: DepartmentPet
  /** "Dogs" */
  label: string
  /** "dog" */
  singular: string
  hero: {
    eyebrow: string
    title: string
    subtitle: string
    imageUrl: string
    ctaLabel: string
    ctaLink: string
  }
  aislesTitle: string
  lifeStagesTitle: string
  stages: DepartmentStage[]
  needsTitle: string
  needs: DepartmentNeed[]
  breedsTitle: string
  breeds: DepartmentBreed[]
  collectionsTitle: string
  collections: StrapiPromoCard[]
  brandsTitle: string
  /** Editor-chosen brands, shown first — but only while they have products. */
  brands: { label: string; url: string }[]
  care: {
    title: string
    note: StrapiExpertNote
    guides: DepartmentGuide[]
  }
}

// ---------------------------------------------------------------------------
// BUILT-IN CONTENT — used field by field wherever the CMS is empty
// ---------------------------------------------------------------------------

interface Fallback {
  label: string
  singular: string
  hero: Omit<DepartmentContent["hero"], "imageUrl">
  lifeStagesTitle: string
  needsTitle: string
  needIds: Need[]
  collections: StrapiPromoCard[]
  note: StrapiExpertNote
}

const FALLBACK: Record<DepartmentPet, Fallback> = {
  dogs: {
    label: "Dogs",
    singular: "dog",
    hero: {
      eyebrow: "The Dog Store",
      title: "Everything for a life well wagged",
      subtitle:
        "Food, treats and festive wear for every breed and every stage, from a first-week puppy to a slow-walking senior.",
      ctaLabel: "Shop all dog products",
      ctaLink: "/products?pet=dogs",
    },
    lifeStagesTitle: "From puppy to senior",
    needsTitle: "What does your dog need?",
    needIds: [
      "digestive-care",
      "joint-care",
      "sensitive-skin-coat",
      "weight-management",
      "fussy-eaters",
      "training-rewards",
      "growth",
      "senior-vitality",
    ],
    collections: [
      { ...FALLBACK_LEAD_COLLECTION.dogs, imageUrl: "/images/photos/festive-pair.webp" },
      {
        eyebrow: "Starter shelf",
        title: "A puppy's first month",
        description: "Starter food, soft treats and the basics a new arrival needs.",
        imageUrl: "/images/guides/pupAdult.webp",
        link: "/products?pet=dogs&q=puppy",
      },
      {
        eyebrow: "The treat drawer",
        title: "Chews worth sitting for",
        description: "Jerky, sticks and dental bones for training days and good-dog moments.",
        imageUrl: "/images/guides/happyBowl.webp",
        link: "/products?pet=dogs&cat=treats",
      },
    ],
    note: {
      quote:
        "Change foods slowly. Mix a little more of the new food into the old one each day for a week; a sensitive stomach settles far better than it does with an overnight switch.",
      ctaLabel: "Visit Kudlz & Care",
      ctaLink: "/kudlz-care",
    },
  },
  cats: {
    label: "Cats",
    singular: "cat",
    hero: {
      eyebrow: "The Cat Store",
      title: "For cats with strong opinions",
      subtitle:
        "Gravy they'll actually finish, treats worth waking up for and festive wear for the ones who allow it.",
      ctaLabel: "Shop all cat products",
      ctaLink: "/products?pet=cats",
    },
    lifeStagesTitle: "From kitten to senior",
    needsTitle: "What does your cat need?",
    needIds: [
      "fussy-eaters",
      "hairball-control",
      "urinary-health",
      "growth",
      "digestive-care",
      "weight-management",
      "senior-vitality",
    ],
    collections: [
      { ...FALLBACK_LEAD_COLLECTION.cats, imageUrl: "/images/photos/festive-pair.webp", title: "Festive kurtas for cats" },
      {
        eyebrow: "Gravy days",
        title: "Wet food they'll finish",
        description: "Pouches and gravies for picky eaters and cats who need more water in their day.",
        imageUrl: "/images/guides/catBowl.webp",
        link: "/products?pet=cats&cat=food",
      },
      {
        eyebrow: "Kitten corner",
        title: "The first few months",
        description: "Kitten food and soft treats for small, fast-growing bodies.",
        imageUrl: "/images/guides/kittenPlay.webp",
        link: "/products?pet=cats&q=kitten",
      },
    ],
    note: {
      quote:
        "Most cats drink less than they need. A wet meal every day is one of the simplest things you can do for their kidneys and urinary health.",
      ctaLabel: "Visit Kudlz & Care",
      ctaLink: "/kudlz-care",
    },
  },
}

const species = (pet: DepartmentPet) => (pet === "dogs" ? "dog" : "cat")

/** Refresh the original seeded artwork while retaining subsequently authored CMS media. */
function refreshDepartmentImage(url: string | undefined, fallback: string): string {
  if (!url) return fallback
  const name = url.split("/").pop()?.split(/[?#]/)[0] ?? ""
  return /^(dog|dog-sit|dog-happy|cat-sit|cat-grin|kitten[-_]hero|festive[-_]pets|pets[-_]products|offers|cat[-_]care[-_]guide|kittens)(?:_[a-f\d]{6,})?\.(webp|png|jpe?g)$/i.test(name) ? fallback : url
}

// ---------------------------------------------------------------------------
// RESOLVERS
// ---------------------------------------------------------------------------

/**
 * The shoppable stages (lib/petMenu), each dressed in the Kudlz & Care copy
 * for it — the CMS entry when there is one, the built-in guide otherwise. A
 * stage keeps its place even with no copy; it is still a way into the shelf.
 */
function resolveStages(pet: DepartmentPet, learn: StrapiLearnPage | null): DepartmentStage[] {
  const cms = (learn?.lifeStages ?? []).filter((s) => s.species === species(pet))
  const builtIn = LIFE_STAGES.filter((s) => s.species === species(pet))

  return menuStages(pet).map((stage) => {
    const fromCms = cms.find((s) => s.stageId === stage.id)
    const fromGuide = builtIn.find((s) => s.id === stage.id)

    return {
      id: stage.id,
      label: fromCms?.label || stage.label,
      ageRange: stage.ageRange,
      keyword: stage.keyword,
      shopHref: stage.href,
      description: fromCms?.description || fromGuide?.description,
      focusAreas: fromCms?.focusAreas.length ? fromCms.focusAreas : fromGuide?.focusAreas ?? [],
      imageUrl: fromCms?.imageUrl || fromGuide?.image,
      careHref: fromCms?.href || fromGuide?.href,
    }
  })
}

function resolveNeeds(pet: DepartmentPet, cms: StrapiPetDepartment | null): DepartmentNeed[] {
  const known = new Map(NEEDS.map((n) => [n.id as string, n]))

  const fromCms = (cms?.needs ?? [])
    .filter((n) => known.has(n.needId))
    .map((n) => ({
      id: n.needId as Need,
      label: n.label,
      description: n.description || known.get(n.needId)?.description,
    }))

  if (fromCms.length > 0) return fromCms

  return FALLBACK[pet].needIds.map((id) => {
    const need = known.get(id)!
    return { id, label: need.label, description: need.description }
  })
}

function resolveGuides(pet: DepartmentPet, learn: StrapiLearnPage | null): DepartmentGuide[] {
  const cms: DepartmentGuide[] = (learn?.questionTopics ?? []).flatMap((q) =>
    q.species === species(pet) && q.title && q.href
      ? [
          {
            title: q.title,
            description: q.description,
            imageUrl: q.imageUrl,
            href: q.href,
            readingTime: q.readingTime,
          },
        ]
      : [],
  )

  const source =
    cms.length > 0
      ? cms
      : QUESTION_TOPICS.filter((q) => q.species === species(pet)).map((q, index) => ({
          title: q.title,
          description: q.description,
          imageUrl: "/images/guides/" + (pet === "dogs" ? ["feeding", "walk", "vet"] : ["catBowl", "kittenPlay", "sleep"])[index % 3] + ".webp",
          href: q.href,
          readingTime: q.readingTime,
        }))

  return source.slice(0, 3)
}

export function resolveDepartmentContent(
  pet: DepartmentPet,
  cms: StrapiPetDepartment | null,
  learn: StrapiLearnPage | null,
): DepartmentContent {
  const base = FALLBACK[pet]

  return {
    pet,
    label: base.label,
    singular: base.singular,
    hero: {
      eyebrow: cms?.heroEyebrow || base.hero.eyebrow,
      title: cms?.heroTitle || base.hero.title,
      subtitle: cms?.heroSubtitle || base.hero.subtitle,
      imageUrl: refreshDepartmentImage(cms?.heroImageUrl, pet === "dogs" ? "/profile-design/pets/dog-wave.webp" : "/profile-design/pets/cat-wave.webp"),
      ctaLabel: cms?.heroCtaLabel || base.hero.ctaLabel,
      ctaLink: cms?.heroCtaLink || base.hero.ctaLink,
    },
    aislesTitle: cms?.categorySectionTitle || "The aisles",
    lifeStagesTitle: cms?.lifeStagesTitle || base.lifeStagesTitle,
    stages: resolveStages(pet, learn),
    needsTitle: cms?.needsTitle || base.needsTitle,
    needs: resolveNeeds(pet, cms),
    breedsTitle: cms?.breedGridTitle || "Shop by breed",
    breeds: resolveBreeds(pet, cms),
    collectionsTitle: cms?.collectionsTitle || "This season's edits",
    collections: cms?.collections.length ? cms.collections.map((card, index) => ({
      ...card,
      imageUrl: refreshDepartmentImage(card.imageUrl, base.collections[index]?.imageUrl || "/images/photos/festive-pair.webp"),
    })) : base.collections,
    brandsTitle: cms?.popularBrandsTitle || "Brands in the pantry",
    brands: cms?.popularBrands ?? [],
    care: {
      title: cms?.guidesTitle || "Read before you shop",
      note: cms?.expertNote ?? base.note,
      guides: resolveGuides(pet, learn),
    },
  }
}
