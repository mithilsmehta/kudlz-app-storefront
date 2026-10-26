/**
 * ============================================================
 * DOGS / CATS — WHAT THE MEGA MENU AND THE STORE PAGE SHARE
 * ============================================================
 *
 * The breeds, the life stages, the lead collection and the hero picture are
 * shown twice: in the Dogs/Cats mega menu on every page, and on /dog and /cat
 * themselves. They are resolved here, once, so the two can never disagree.
 *
 * Kept apart from lib/petDepartment.ts on purpose. The menu is in every
 * page's bundle; the page module carries the Kudlz & Care fallbacks and the
 * need copy, which the menu has no use for and every page would otherwise pay
 * to download.
 */

import { catBreeds, dogBreeds } from "@/lib/breeds"
import { slugify } from "@/lib/slugify"
import type { StrapiPetPage, StrapiPromoCard } from "@/lib/strapi"

export type DepartmentPet = "dogs" | "cats"

export interface DepartmentBreed {
  name: string
  imageUrl?: string
  href: string
  tagline?: string
}

export interface MenuStage {
  id: string
  label: string
  ageRange: string
  /** Word matched against product titles — what the stage's listing filters on. */
  keyword: string
  href: string
}

/** The picture of the pet itself, when Strapi has none. Transparent cut-outs. */
export const DEPARTMENT_HERO_IMAGE: Record<DepartmentPet, string> = {
  dogs: "/images/pets/dog-sit.webp",
  cats: "/images/pets/cat-sit.webp",
}

/**
 * Life stages as the catalogue can shop them. The labels and age bands are
 * facts about the species rather than editorial copy, so they live in code;
 * the store page layers the Kudlz & Care descriptions over these.
 */
const STAGES: Record<DepartmentPet, Omit<MenuStage, "href">[]> = {
  dogs: [
    { id: "puppy", label: "Puppy", ageRange: "0 – 12 months", keyword: "puppy" },
    { id: "adult", label: "Adult", ageRange: "1 – 7 years", keyword: "adult" },
    { id: "senior", label: "Senior", ageRange: "7 years +", keyword: "senior" },
  ],
  cats: [
    { id: "kitten", label: "Kitten", ageRange: "0 – 12 months", keyword: "kitten" },
    { id: "adult", label: "Adult", ageRange: "1 – 10 years", keyword: "adult" },
    { id: "senior", label: "Senior", ageRange: "10 years +", keyword: "senior" },
  ],
}

export const menuStages = (pet: DepartmentPet): MenuStage[] =>
  STAGES[pet].map((stage) => ({ ...stage, href: `/products?pet=${pet}&q=${stage.keyword}` }))

/** The lead edit when Strapi has no collections — also the menu's promo card. */
export const FALLBACK_LEAD_COLLECTION: Record<DepartmentPet, StrapiPromoCard> = {
  dogs: {
    eyebrow: "Festive edit",
    title: "Dressed for the celebrations",
    description:
      "Kurtas, sherwanis and lehengas cut for four legs, for Diwali, weddings and every family photo in between.",
    imageUrl: "/images/hero/festive-pets.webp",
    link: "/products?pet=dogs&cat=fashion",
    badge: "Seasonal",
  },
  cats: {
    eyebrow: "Festive edit",
    title: "Dressed for the celebrations",
    description: "Frocks, kurtas and lehengas in cat sizes, for the ones who will sit still for a photo.",
    imageUrl: "/images/hero/festive-pets.webp",
    link: "/products?pet=cats&cat=fashion",
    badge: "Seasonal",
  },
}

/**
 * CMS breed portraits when there are any, else the breed registry — the same
 * breeds /shop-by-need has pages for, so every portrait leads somewhere real.
 */
export function resolveBreeds(pet: DepartmentPet, cms: StrapiPetPage | null): DepartmentBreed[] {
  const registry = pet === "dogs" ? dogBreeds() : catBreeds()

  const fromCms = (cms?.breedGrid ?? [])
    .filter((b) => b.name)
    .map((b) => {
      /* Matched on the breed-page slug in the link first: editors write
         "Persian" where the registry says "Persian Cat", and a name-only match
         lost that breed's tagline and fallback photo. */
      const linked = b.link?.match(/\/shop-by-(?:need|breed)\/([^/?#]+)/)?.[1]
      const known = registry.find(
        (r) =>
          r.slug === linked ||
          r.slug === slugify(b.name) ||
          r.name.toLowerCase() === b.name.toLowerCase(),
      )
      return {
        name: b.name,
        // The registry's illustrated set wins so every breed tile matches; a CMS upload only fills a breed with none.
        imageUrl: known?.imageUrl || b.imageUrl,
        href: b.link || (known ? `/shop-by-need/${known.slug}` : `/products?pet=${pet}`),
        tagline: known?.tagline,
      }
    })

  if (fromCms.length > 0) return fromCms

  return registry.map((b) => ({
    name: b.name,
    imageUrl: b.imageUrl,
    href: `/shop-by-need/${b.slug}`,
    tagline: b.tagline,
  }))
}

/** The mega menu's promo card: its own field, else the first collection, else the built-in edit. */
export function resolveMenuFeature(pet: DepartmentPet, cms: StrapiPetPage | null): StrapiPromoCard {
  return cms?.megaMenuFeature ?? cms?.firstCollection ?? {
    ...FALLBACK_LEAD_COLLECTION[pet],
    title: pet === "cats" ? "Festive kurtas for cats" : "Dressed for the celebrations",
    imageUrl: "/images/photos/festive-pair.webp",
  }
}
