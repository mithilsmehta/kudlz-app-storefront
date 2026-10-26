/**
 * ============================================================
 * KUDLZ & CARE — SHARED HELPERS
 * ============================================================
 *
 * The guides themselves come from lib/articles.ts. This file holds what the
 * rest of the page reads from the Strapi Kudlz & Care entry (hero image,
 * dog-vs-cat rows, FAQs — Strapi first, local fallback for both), plus
 * the small helpers the page, the guide cards and the "my pet" panel share.
 *
 * FILTERS
 * /kudlz-care reads ?species=dog|cat, ?topic=, ?q= and the older ?category=
 * (a slug matched against guide categories, e.g. "nutrition" → Dog Nutrition).
 * careHref builds the species/category form, which links from the dog and cat
 * department pages and the "my pet" panel use.
 */

import type { StrapiFaq, StrapiLearnPage } from "./strapi"
import {
  CARE_COPY,
  CARE_SHORTS,
  COMPARISON_ROWS,
  FAQS,
  FAQ_TITLE,
  type CareCopy,
  type CareShort,
  type Species,
} from "./kudlzCareContent"

export type CareSpecies = "dog" | "cat"

export interface CareComparisonRow {
  area: string
  dog: string
  cat: string
}

export interface KudlzCareContent {
  copy: CareCopy
  shorts: CareShort[]
  heroImage?: string
  comparison: CareComparisonRow[]
  faqs: StrapiFaq[]
  faqTitle?: string
}

/** Where the guide list lives. `#guides` because existing links (the /dog and /cat pages, Strapi hrefs) already point there. */
export const GUIDES_ANCHOR = "guides"

export function parseSpecies(value?: string | null): CareSpecies | undefined {
  return value === "dog" || value === "cat" ? value : undefined
}

export function careHref(filters: { species?: CareSpecies; category?: string }, hash?: string): string {
  const query = new URLSearchParams()
  if (filters.species) query.set("species", filters.species)
  if (filters.category) query.set("category", filters.category)

  const qs = query.toString()
  return `/kudlz-care${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`
}

export function inferSpecies(text: string): Species {
  const t = text.toLowerCase()
  const dog = /\b(dog|dogs|puppy|puppies)\b/.test(t)
  const cat = /\b(cat|cats|kitten|kittens)\b/.test(t)
  if (dog && !cat) return "dog"
  if (cat && !dog) return "cat"
  return "both"
}

export function readingTime(content?: string): string | undefined {
  const words = content?.trim().split(/\s+/).length ?? 0
  if (words < 50) return undefined
  return `${Math.max(1, Math.round(words / 200))} min read`
}

export function buildKudlzCareContent(page: StrapiLearnPage | null): KudlzCareContent {
  const comparison: CareComparisonRow[] = page?.comparisonRows.length
    ? page.comparisonRows
        .filter((r) => r.area)
        .map((r) => ({ area: r.area, dog: r.dogValue ?? "", cat: r.catValue ?? "" }))
    : COMPARISON_ROWS

  return {
    copy: { ...CARE_COPY, ...page?.copy },
    shorts: page?.shorts.length ? page.shorts : CARE_SHORTS,
    heroImage: page?.heroImageUrl,
    comparison,
    faqs: page?.faqs.length ? page.faqs : FAQS,
    faqTitle: page?.faqSectionTitle || FAQ_TITLE,
  }
}
