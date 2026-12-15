/**
 * ============================================================
 * JSON-LD BUILDERS
 * ============================================================
 *
 * Plain object builders for schema.org structured data — no schema-dts
 * dependency; these types are small and stable enough that hand-written
 * interfaces are simpler than pulling in and version-pinning a generated
 * type package for them.
 *
 * EVERY BUILDER HERE IS "GARBAGE IN, GARBAGE OUT" ON PURPOSE: none of them
 * invent data. A caller passes only what it actually has, and a field left
 * undefined is genuinely absent from the page — never faked to fill out the
 * schema. Whether to call a builder at all (e.g. skipping aggregateRating
 * when a product has no real reviews) is the caller's job, not this file's.
 */

import { SITE_URL } from "./siteUrl"

/** Turns a site-relative path into an absolute URL using the same base every other absolute link on the site uses. */
export const absoluteUrl = (path: string): string =>
  path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`

export interface OrganizationInput {
  name: string
  url: string
  logoUrl?: string
  sameAs?: string[]
  contactEmail?: string
  contactPhone?: string
}

export function organizationSchema(input: OrganizationInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: input.name,
    url: input.url,
    ...(input.logoUrl && { logo: input.logoUrl }),
    ...(input.sameAs?.length && { sameAs: input.sameAs }),
    ...((input.contactEmail || input.contactPhone) && {
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        ...(input.contactEmail && { email: input.contactEmail }),
        ...(input.contactPhone && { telephone: input.contactPhone }),
      },
    }),
  }
}

export interface WebSiteInput {
  name: string
  url: string
  searchPath?: string // e.g. "/search?q={search_term_string}"
}

export function websiteSchema(input: WebSiteInput) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: input.name,
    url: input.url,
    ...(input.searchPath && {
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: absoluteUrl(input.searchPath),
        },
        "query-input": "required name=search_term_string",
      },
    }),
  }
}

export interface BreadcrumbInput {
  name: string
  path: string
}

export function breadcrumbListSchema(items: BreadcrumbInput[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export interface OfferInput {
  price: number
  priceCurrency: string
  availability: "InStock" | "OutOfStock" | "PreOrder"
  url: string
  priceValidUntil?: string // ISO date
}

export interface ImageObjectInput {
  url: string
  width?: number
  height?: number
  caption?: string
}

export function imageObjectSchema(input: ImageObjectInput) {
  return {
    "@type": "ImageObject",
    url: absoluteUrl(input.url),
    ...(input.width && { width: input.width }),
    ...(input.height && { height: input.height }),
    ...(input.caption && { caption: input.caption }),
  }
}

export interface AggregateRatingInput {
  ratingValue: number
  reviewCount: number
  bestRating?: number
  worstRating?: number
}

export interface ReviewInput {
  authorName: string
  reviewBody: string
  ratingValue: number
  datePublished?: string
}

export interface ProductInput {
  name: string
  description?: string
  sku?: string
  brand?: string
  url: string
  images: string[]
  offers?: OfferInput | OfferInput[]
  /** Only ever passed with real, published, moderated review data — never placeholder or seed-time numbers. */
  aggregateRating?: AggregateRatingInput
  reviews?: ReviewInput[]
}

export function productSchema(input: ProductInput) {
  // Normalised first so an empty array means "no offers" rather than reaching
  // toOffer() with undefined.
  const offerList = input.offers ? [input.offers].flat() : []
  const offers =
    offerList.length > 1
      ? {
          "@type": "AggregateOffer",
          lowPrice: Math.min(...offerList.map((o) => o.price)),
          highPrice: Math.max(...offerList.map((o) => o.price)),
          priceCurrency: offerList[0].priceCurrency,
          offerCount: offerList.length,
          offers: offerList.map(toOffer),
        }
      : offerList.length === 1
        ? toOffer(offerList[0])
        : undefined

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    ...(input.description && { description: input.description }),
    ...(input.sku && { sku: input.sku }),
    ...(input.brand && { brand: { "@type": "Brand", name: input.brand } }),
    url: absoluteUrl(input.url),
    ...(input.images.length && { image: input.images.map(absoluteUrl) }),
    ...(offers && { offers }),
    ...(input.aggregateRating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: input.aggregateRating.ratingValue,
        reviewCount: input.aggregateRating.reviewCount,
        bestRating: input.aggregateRating.bestRating ?? 5,
        worstRating: input.aggregateRating.worstRating ?? 1,
      },
    }),
    ...(input.reviews?.length && {
      review: input.reviews.map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: r.authorName },
        reviewBody: r.reviewBody,
        reviewRating: {
          "@type": "Rating",
          ratingValue: r.ratingValue,
          bestRating: 5,
          worstRating: 1,
        },
        ...(r.datePublished && { datePublished: r.datePublished }),
      })),
    }),
  }
}

function toOffer(offer: OfferInput) {
  return {
    "@type": "Offer",
    price: offer.price,
    priceCurrency: offer.priceCurrency,
    availability: `https://schema.org/${offer.availability}`,
    url: absoluteUrl(offer.url),
    ...(offer.priceValidUntil && { priceValidUntil: offer.priceValidUntil }),
  }
}

export interface FaqInput {
  question: string
  /** Plain text or simple HTML — whatever FaqSection rendered for this entry, so schema and visible content always match. */
  answerHtml: string
}

/** FAQ answers may carry "[text](/path)" links; structured data stays plain text. */
const stripFaqLinks = (answer: string) => answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")

export function faqPageSchema(faqs: FaqInput[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: stripFaqLinks(faq.answerHtml),
      },
    })),
  }
}

export interface ItemListInput {
  name?: string
  items: { name: string; url: string; imageUrl?: string }[]
}

export function itemListSchema(input: ItemListInput) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    ...(input.name && { name: input.name }),
    itemListElement: input.items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.url),
      ...(item.imageUrl && { image: absoluteUrl(item.imageUrl) }),
    })),
  }
}

export interface VideoObjectInput {
  name: string
  description: string
  thumbnailUrl: string
  uploadDate: string // ISO date
  contentUrl?: string
  embedUrl?: string
}

export function videoObjectSchema(input: VideoObjectInput) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: input.name,
    description: input.description,
    thumbnailUrl: [absoluteUrl(input.thumbnailUrl)],
    uploadDate: input.uploadDate,
    ...(input.contentUrl && { contentUrl: absoluteUrl(input.contentUrl) }),
    ...(input.embedUrl && { embedUrl: absoluteUrl(input.embedUrl) }),
  }
}
