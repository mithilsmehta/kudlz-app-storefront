/**
 * ============================================================
 * KUDLZ PET CARE JOURNAL (/blog)
 * ============================================================
 *
 * The footer's "Blog": a light, editorial magazine over the Kudlz & Care
 * guides (lib/articles.ts). Every card opens the guide's /kudlz-care/[slug]
 * page — this route is a second way in, not a second copy of the content.
 *
 *   masthead + search → topic ticker → cover story → topic filters
 *   → magazine grid (2 large, then 4) → dark CTA band
 *
 * Filtering is URL params (?category=&q=) read on the server: search is a
 * plain GET form and topics are plain links, so both work without JS and are
 * crawlable. A filtered view drops the cover story and shows a plain grid.
 * Filtered views canonicalize to /blog.
 *
 * h1-check: expected 1
 */

import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { ArticleCard, ArticleCover, ArticleMeta } from "@/components/articles/ArticleCard"
import JsonLd from "@/components/seo/JsonLd"
import { ArrowRight, ChevronRight, Search, X } from "@/components/icons"
import { articleCategories, articleHref, getArticles, matchesQuery } from "@/lib/articles"
import { BLOG_COPY, BLOG_CTA_LINKS, BLOG_SEO } from "@/lib/blogContent"
import { breadcrumbListSchema } from "@/lib/seo/schema"
import { getBlogPage } from "@/lib/strapi"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getBlogPage())?.seo
  const title = seo?.metaTitle || BLOG_SEO.title
  const description = seo?.metaDescription || BLOG_SEO.description

  return {
    title: { absolute: title },
    description,
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || "/blog" },
    openGraph: {
      title,
      description,
      url: "/blog",
      images: [seo?.ogImageUrl || "/images/blog/dog-food-age-breed-size.webp"],
    },
  }
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kudlz-primary"

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""
}

function blogHref(category: string, q: string, hash = "guides"): string {
  const params = new URLSearchParams()
  if (category) params.set("category", category)
  if (q) params.set("q", q)
  const qs = params.toString()
  return `/blog${qs ? `?${qs}` : ""}#${hash}`
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [articles, params, blogPage] = await Promise.all([getArticles(), searchParams, getBlogPage()])

  const copy = { ...BLOG_COPY, ...blogPage?.copy }
  const ctaLinks = blogPage?.ctaLinks.length ? blogPage.ctaLinks : BLOG_CTA_LINKS

  /* The last word of the heading is the outlined one. */
  const titleWords = copy.title.trim().split(/\s+/)
  const titleAccent = titleWords.length > 1 ? titleWords.pop() : undefined
  const titleLead = titleAccent ? titleWords.join(" ") : copy.title

  const categories = articleCategories(articles)
  const requested = one(params.category)
  const category = categories.find((c) => c.toLowerCase() === requested.toLowerCase()) ?? ""
  const q = one(params.q)
  const filtered = Boolean(category || q)

  const results = articles.filter((a) => (!category || a.category?.trim() === category) && (!q || matchesQuery(a, q)))
  const cover = filtered ? undefined : articles[0]
  const rest = cover ? results.slice(1) : results
  const large = filtered ? [] : rest.slice(0, 2)
  const small = filtered ? rest : rest.slice(2)
  // Counted over the search matches, so the chips agree with the results (QA BUG-024).
  const matching = q ? articles.filter((a) => matchesQuery(a, q)) : articles
  const countOf = (c: string) => matching.filter((a) => a.category?.trim() === c).length

  return (
    <div className="overflow-x-clip kudlz-paper text-kudlz-ink">
      <JsonLd
        data={breadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Pet Care Journal", path: "/blog" },
        ])}
      />

      {/* ============ MASTHEAD ============ */}
      <section aria-labelledby="journal-title" className="relative isolate pt-6 md:pt-8">
        <div aria-hidden="true" className="absolute -right-32 top-10 -z-10 h-[420px] w-[420px] rounded-full bg-[#ff7b00] opacity-60 blur-[110px]" />
        <div aria-hidden="true" className="absolute -left-40 top-64 -z-10 h-[360px] w-[360px] rounded-full bg-[#f2f3f8] opacity-70 blur-[110px]" />

        <div className="kudlz-container">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-[12px] text-kudlz-faint">
              <li>
                <Link href="/" className="hover:text-kudlz-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" />
              </li>
              <li aria-current="page" className="text-kudlz-body">
                Pet Care Journal
              </li>
            </ol>
          </nav>

          <div className="mt-8 border-b border-kudlz-ink/15 pb-3 md:mt-12">
            <p className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.22em] text-kudlz-muted">
              <span>{copy.mastheadLeft}</span>
              <span className="hidden sm:inline">{copy.mastheadRight}</span>
            </p>
          </div>

          <h1
            id="journal-title"
            className="mt-6 font-display text-[54px] font-bold leading-[0.9] tracking-[-0.055em] text-kudlz-ink sm:text-[88px] lg:text-[132px]"
          >
            {titleLead}
            {titleAccent && (
              <>
                {" "}
                <span className="text-transparent [-webkit-text-stroke:2px_#ff7b00] lg:[-webkit-text-stroke:3px_#ff7b00]">
                  {titleAccent}
                </span>
              </>
            )}
          </h1>

          <div className="mt-8 grid gap-8 border-t border-kudlz-ink/15 pt-8 md:grid-cols-[1fr_auto] md:items-end md:gap-16">
            <p className="max-w-[52ch] text-[16px] leading-7 text-kudlz-body md:text-[18px] md:leading-8">
              {copy.intro}
            </p>

            <form action="/blog#guides" method="get" role="search" className="w-full md:w-[420px]">
              {category && <input type="hidden" name="category" value={category} />}
              <label htmlFor="journal-search" className="sr-only">
                Search the journal
              </label>
              <div className="flex min-h-[54px] items-center gap-2 rounded-full border border-kudlz-ink/15 bg-white pl-5 pr-1.5 shadow-[0_14px_40px_-24px_rgba(0,2,90,0.45)] focus-within:border-kudlz-primary">
                <Search className="h-[18px] w-[18px] shrink-0 text-kudlz-faint" aria-hidden="true" />
                <input
                  id="journal-search"
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder={copy.searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-kudlz-ink placeholder:text-kudlz-faint focus:outline-none"
                />
                {q && (
                  <Link
                    href={blogHref(category, "")}
                    aria-label="Clear search"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-kudlz-muted hover:bg-kudlz-surface"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                <button
                  type="submit"
                  className="min-h-[42px] rounded-full bg-kudlz-primary px-5 text-[14px] font-semibold text-white hover:bg-kudlz-darker"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Topic ticker — decorative; the real topic links are below. */}
        {categories.length > 0 && (
          <div aria-hidden="true" className="marquee-viewport mt-12 overflow-hidden border-y border-kudlz-ink/10 bg-white/60 py-4 md:mt-16">
            <div className="flex w-max animate-marquee gap-10 [animation-duration:40s]">
              {[...Array(4)].flatMap((_, n) =>
                categories.map((c) => (
                  <span key={`${n}-${c}`} className="flex items-center gap-10 font-display text-[22px] font-bold tracking-[-0.02em] text-kudlz-ink/80 md:text-[28px]">
                    {c}
                    <span className="text-kudlz-coral">✦</span>
                  </span>
                )),
              )}
            </div>
          </div>
        )}
      </section>

      {/* ============ COVER STORY ============ */}
      {cover && (
        <section aria-labelledby="cover-title" className="kudlz-container py-14 md:py-20">
          <h2 id="cover-title" className="sr-only">
            Cover story
          </h2>
          <Link href={articleHref(cover)} className={`group relative grid items-center lg:grid-cols-12 ${FOCUS} rounded-[32px]`}>
            <div className="relative aspect-[3/2] overflow-hidden rounded-[32px] bg-kudlz-surface shadow-[0_40px_80px_-50px_rgba(9,11,96,0.6)] lg:col-span-8 lg:col-start-1 lg:row-start-1">
              <ArticleCover article={cover} priority sizes="(min-width: 1024px) 66vw, 100vw" />
              <span className="absolute left-5 top-5 rotate-[-6deg] rounded-full bg-kudlz-coral px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-kudlz-deepest shadow-lg md:left-8 md:top-8">
                {copy.coverStoryBadge}
              </span>
            </div>
            <div className="relative -mt-8 mx-4 rounded-[28px] bg-white p-6 shadow-[0_30px_60px_-30px_rgba(9,11,96,0.45)] ring-1 ring-kudlz-border sm:mx-8 md:p-10 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mt-0">
              <ArticleMeta article={cover} />
              <p className="mt-4 font-display text-[26px] font-bold leading-[1.08] tracking-[-0.03em] text-kudlz-ink md:text-[38px]">
                {cover.title}
              </p>
              {cover.excerpt && <p className="mt-4 line-clamp-4 text-[15px] leading-7 text-kudlz-body">{cover.excerpt}</p>}
              <span className="mt-7 inline-flex items-center gap-3 text-[15px] font-semibold text-kudlz-primary">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-kudlz-primary text-white transition-transform duration-300 motion-safe:group-hover:-rotate-45">
                  <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                {copy.coverStoryLinkLabel}
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* ============ TOPICS + GRID ============ */}
      <section id="guides" aria-labelledby="guides-title" className="scroll-mt-24 pb-16 md:pb-24">
        <div className="kudlz-container">
          <div className="flex flex-col gap-5 border-t border-kudlz-ink/15 pt-8 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="guides-title" className="font-display text-[30px] font-bold leading-none tracking-[-0.03em] text-kudlz-ink md:text-[44px]">
              {filtered ? copy.guidesFilteredTitle : copy.guidesTitle}
            </h2>

            {categories.length > 1 && (
              <nav aria-label="Journal topics">
                <ul className="flex flex-wrap gap-2">
                  {["", ...categories].map((c) => {
                    const active = c === category
                    return (
                      <li key={c || "all"}>
                        <Link
                          href={blogHref(c, q)}
                          aria-current={active ? "page" : undefined}
                          className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-colors ${FOCUS} ${
                            active
                              ? "border-kudlz-ink bg-kudlz-ink text-white"
                              : "border-kudlz-ink/15 bg-white text-kudlz-body hover:border-kudlz-ink/40"
                          }`}
                        >
                          {c || copy.allTopicsLabel}
                          <span
                            className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-white/20 text-white" : "bg-kudlz-bg text-kudlz-muted"}`}
                          >
                            {c ? countOf(c) : matching.length}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            )}
          </div>

          {filtered && (
            <p className="mt-6 text-[14px] text-kudlz-muted" aria-live="polite">
              {results.length} {results.length === 1 ? "guide" : "guides"}
              {q && <> for &ldquo;{q}&rdquo;</>}
              {category && <> in {category}</>}
              {" · "}
              <Link href="/blog#guides" className="font-semibold text-kudlz-primary underline underline-offset-2">
                Clear filters
              </Link>
            </p>
          )}

          {results.length === 0 ? (
            <div className="mt-10 rounded-[28px] border border-dashed border-kudlz-ink/20 bg-white p-12 text-center">
              <p className="font-display text-[24px] font-bold text-kudlz-ink">{copy.emptyTitle}</p>
              <p className="mt-2 text-[14px] text-kudlz-muted">{copy.emptyText}</p>
              <Link
                href="/blog#guides"
                className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-kudlz-primary px-6 text-[14px] font-semibold text-white hover:bg-kudlz-darker"
              >
                See every guide
              </Link>
            </div>
          ) : (
            <>
              {large.length > 0 && (
                <ul className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2">
                  {large.map((a) => (
                    <li key={a.slug}>
                      <Link href={articleHref(a)} className={`group block rounded-[28px] ${FOCUS}`}>
                        <div className="relative aspect-[3/2] overflow-hidden rounded-[28px] bg-kudlz-surface">
                          <ArticleCover article={a} sizes="(min-width: 768px) 48vw, 100vw" />
                        </div>
                        <ArticleMeta article={a} className="mt-5" />
                        <h3 className="mt-2 font-display text-[24px] font-bold leading-[1.12] tracking-[-0.02em] text-kudlz-ink transition-colors group-hover:text-kudlz-coral-ink md:text-[30px]">
                          {a.title}
                        </h3>
                        {a.excerpt && <p className="mt-3 line-clamp-2 max-w-[60ch] text-[15px] leading-7 text-kudlz-muted">{a.excerpt}</p>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {small.length > 0 && (
                <ul
                  className={`mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 ${
                    filtered ? "lg:grid-cols-3" : "border-t border-kudlz-ink/10 pt-12 lg:grid-cols-4"
                  }`}
                >
                  {small.map((a) => (
                    <li key={a.slug}>
                      <ArticleCard article={a} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>

      {/* ============ CTA BAND ============ */}
      <section aria-labelledby="journal-cta" className="kudlz-container pb-16 md:pb-24">
        <div className="relative isolate grid overflow-hidden rounded-[36px] bg-kudlz-deepest text-white md:grid-cols-[1.15fr_1fr]">
          <div aria-hidden="true" className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-kudlz-coral opacity-25 blur-[100px]" />
          <div className="px-6 py-12 md:px-14 md:py-16">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-kudlz-coral-soft">{copy.ctaEyebrow}</p>
            <h2 id="journal-cta" className="mt-3 font-display text-[34px] font-bold leading-[1.02] tracking-[-0.035em] md:text-[52px]">
              {copy.ctaTitle}
            </h2>
            <p className="mt-4 max-w-[44ch] text-[15px] leading-7 text-white/70 md:text-[17px]">
              {copy.ctaBody}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {ctaLinks.map((l, i) => (
                <Link
                  key={l.url}
                  href={l.url}
                  className={`inline-flex min-h-[50px] items-center rounded-full px-7 text-[15px] ${
                    i === 0
                      ? "bg-kudlz-coral font-bold text-kudlz-deepest hover:bg-[#ff7b00]"
                      : i === 1
                        ? "bg-white font-semibold text-kudlz-deepest hover:bg-white/90"
                        : "border border-white/25 font-semibold text-white hover:border-white"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="relative min-h-[260px] md:min-h-0">
            <Image
              src="/images/brands/dogs-combo.webp"
              alt=""
              fill
              sizes="(min-width: 768px) 42vw, 100vw"
              className="object-contain object-bottom px-6 pt-8 drop-shadow-[0_30px_30px_rgba(0,0,0,0.5)]"
            />
          </div>
        </div>
      </section>
    </div>
  )
}

