/**
 * Pet Care Journal (/blog) — the page's own copy.
 *
 * The guides it lists are the Kudlz & Care articles (lib/articles.ts); this
 * file is only the words around them. Each field is overridden one by one by
 * the Strapi "Pet Care Journal" entry when it is filled in; an empty field
 * keeps the text below.
 */

export interface BlogCopy {
  mastheadLeft: string
  mastheadRight: string
  title: string
  intro: string
  searchPlaceholder: string
  coverStoryBadge: string
  coverStoryLinkLabel: string
  guidesTitle: string
  guidesFilteredTitle: string
  allTopicsLabel: string
  emptyTitle: string
  emptyText: string
  ctaEyebrow: string
  ctaTitle: string
  ctaBody: string
}

export interface BlogLink {
  label: string
  url: string
}

export const BLOG_COPY: BlogCopy = {
  mastheadLeft: "Kudlz · Guides for dog & cat parents",
  mastheadRight: "Nutrition · Health · Buying",
  title: "The Pet Care Journal",
  intro:
    "Honest, practical reading on what to feed, what to buy and what to watch for — so everyday decisions for your dog or cat feel a little easier.",
  searchPlaceholder: "Search the journal",
  coverStoryBadge: "Cover story",
  coverStoryLinkLabel: "Read the cover story",
  guidesTitle: "Latest reading",
  guidesFilteredTitle: "Your results",
  allTopicsLabel: "Everything",
  emptyTitle: "Nothing in the journal matches that yet.",
  emptyText: "Try a shorter search or another topic.",
  ctaEyebrow: "Done reading?",
  ctaTitle: "Every pet deserves better care.",
  ctaBody: "Put the guides to work — find food and everyday essentials for your dog or cat.",
}

export const BLOG_CTA_LINKS: BlogLink[] = [
  { label: "Shop for dogs", url: "/dog" },
  { label: "Shop for cats", url: "/cat" },
  { label: "Kudlz & Care", url: "/kudlz-care" },
]

export const BLOG_SEO = {
  title: "Pet Care Journal | Kudlz",
  description:
    "Practical guides on dog and cat nutrition, health, buying pet food and everyday care for Indian pet parents.",
}
