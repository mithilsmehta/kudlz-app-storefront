/**
 * Shared by the Pet Care Journal (/blog), the Kudlz & Care page and the guide
 * detail page (/kudlz-care/[slug]). Articles live on the Kudlz & Care single
 * the Blog Posts collection in Strapi (see getBlogPosts) — this file only
 * reads, renders and pairs them; it never holds article copy of its own.
 */

import { marked } from "marked"
import sanitizeHtml from "sanitize-html"

import type { Product } from "./api"
import { CARE_ARTICLES } from "./careArticles"
import { inferSpecies } from "./kudlzCare"
import { getCategory, getPetTypes } from "./productFacets"
import { slugify } from "./slugify"
import { getBlogPosts, type StrapiArticle } from "./strapi"

/** This store's Blog Posts from Strapi when it has any; otherwise the content team's guides in lib/careArticles. */
export async function getArticles(): Promise<StrapiArticle[]> {
  const cms = (await getBlogPosts()).filter((a) => a.title && a.slug)
  return (cms.length ? cms : CARE_ARTICLES).slice().sort((a, b) => a.order - b.order)
}

export function articleHref(article: Pick<StrapiArticle, "slug">): string {
  return `/kudlz-care/${article.slug}`
}

/** Distinct article categories, in article order. */
export function articleCategories(articles: StrapiArticle[]): string[] {
  return [...new Set(articles.map((a) => a.category?.trim()).filter((c): c is string => Boolean(c)))]
}

/** Every word of the query appears somewhere in the article. */
export function matchesQuery(article: StrapiArticle, query: string): boolean {
  const haystack = `${article.title} ${article.excerpt ?? ""} ${article.category ?? ""} ${article.content ?? ""}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function articleSpecies(article: StrapiArticle) {
  return inferSpecies(`${article.title} ${article.category ?? ""}`)
}

export interface ArticleHeading {
  id: string
  text: string
}

/**
 * Strapi richtext (Markdown) → sanitized HTML, with an id on every h2 so the
 * table of contents can link to it. `breaks` keeps single newlines as line
 * breaks, which is how the page rendered plain-text articles before.
 */
export function renderArticle(markdown: string): { html: string; headings: ArticleHeading[] } {
  const clean = sanitizeHtml(marked.parse(markdown, { async: false, breaks: true }) as string, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["h2", "h3", "h4", "img"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "width", "height"],
    },
    transformTags: {
      // Only outbound links are nofollow — internal links should pass through normally.
      a: (tagName, attribs) => ({
        tagName,
        attribs: /^https?:\/\//i.test(attribs.href ?? "")
          ? { ...attribs, rel: "nofollow noopener noreferrer", target: "_blank" }
          : attribs,
      }),
    },
  })

  const headings: ArticleHeading[] = []
  const used = new Map<string, number>()
  const html = clean.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim()
    const base = slugify(text) || "section"
    const n = used.get(base) ?? 0
    used.set(base, n + 1)
    const id = n ? `${base}-${n}` : base
    headings.push({ id, text })
    return `<h2 id="${id}">${inner}</h2>`
  })

  return { html, headings }
}

const FOOD_TOPIC = /\b(food|feeding|nutrition|diet|kibble)\b/i

/**
 * Real catalogue products to show under a guide. Only food/feeding guides get
 * any — health guides should send readers to a vet, not to a shelf. Returns []
 * when the guide is not about food or nothing in stock matches; the section
 * then hides.
 */
export function relatedProducts(article: StrapiArticle, catalogue: Product[], limit = 4): Product[] {
  const text = `${article.title} ${article.category ?? ""}`
  if (!FOOD_TOPIC.test(text)) return []

  const species = articleSpecies(article)
  const wanted = species === "dog" ? ["dogs"] : species === "cat" ? ["cats"] : ["dogs", "cats"]

  return catalogue
    .filter((p) => getCategory(p) === "food" && getPetTypes(p).some((t) => wanted.includes(t)))
    .slice(0, limit)
}
