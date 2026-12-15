/**
 * ============================================================
 * KUDLZ & CARE — GUIDE DETAIL
 * ============================================================
 *
 * Opens from any guide card on /kudlz-care or /blog. Guides are the Kudlz
 * posts in the Strapi Blog Posts collection (see lib/articles.ts), so this
 * route fetches them and finds the article by slug.
 *
 * The body is Strapi richtext (Markdown), rendered and sanitized on the
 * server. Guides with three or more sections get a table of contents. Food
 * guides show a few real in-stock catalogue products; other guides show none.
 *
 * h1-check: expected 1
 */

import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound, unstable_rethrow } from "next/navigation"

import ProductCard from "@/components/ProductCard"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import JsonLd from "@/components/seo/JsonLd"
import { ArrowRight } from "@/components/icons"
import { getCatalogue, type Product } from "@/lib/api"
import { getArticles, relatedProducts, renderArticle } from "@/lib/articles"
import { inferSpecies, readingTime } from "@/lib/kudlzCare"
import { breadcrumbListSchema } from "@/lib/seo/schema"
import { getLearnPage, getPageCopy, getPageImage } from "@/lib/strapi"
import { ArticleCard } from "@/components/articles/ArticleCard"

const ARTICLE_HERO_FALLBACK = "/images/blog/nutrition-guide.webp"

const PROSE = `article-prose 
  text-[16px] leading-[1.8] text-kudlz-body
  [&>*:first-child]:mt-0
  [&_h2]:mt-12 [&_h2]:font-semibold [&_h2]:text-kudlz-ink [&_h2]:scroll-mt-28 [&_h2]:font-display [&_h2]:text-[24px] [&_h2]:leading-tight [&_h2]:tracking-[-0.015em] md:[&_h2]:text-[28px]
  [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-[19px] [&_h3]:font-semibold [&_h3]:text-kudlz-ink
  [&_h4]:mt-6 [&_h4]:text-[16px] [&_h4]:font-semibold [&_h4]:text-kudlz-ink
  [&_p]:mt-4
  [&_strong]:font-semibold [&_strong]:text-kudlz-ink
  [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_ul]:marker:text-kudlz-coral
  [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6
  [&_a]:font-semibold [&_a]:text-kudlz-primary [&_a]:underline [&_a]:underline-offset-2
  [&_blockquote]:mt-6 [&_blockquote]:border-l-4 [&_blockquote]:border-kudlz-coral [&_blockquote]:bg-kudlz-surface/60 [&_blockquote]:px-5 [&_blockquote]:py-3
  [&_img]:mt-6 [&_img]:rounded-[18px]
  [&_hr]:my-10 [&_hr]:border-kudlz-border
  [&_table]:mt-6 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-left [&_table]:text-[15px]
  [&_th]:border-b-2 [&_th]:border-kudlz-border [&_th]:py-2.5 [&_th]:pr-6 [&_th]:font-semibold [&_th]:text-kudlz-ink
  [&_td]:border-b [&_td]:border-kudlz-divider [&_td]:py-2.5 [&_td]:pr-6 [&_td]:align-top
`

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [articles, t, img] = await Promise.all([getArticles(), getPageCopy("kudlz-care"), getPageImage("kudlz-care")])
  const article = articles.find((a) => a.slug === slug)

  if (!article) return { title: t("kudlz-care.article.not-found", "Guide not found") }

  const seo = article.seo
  const description =
    seo?.metaDescription?.trim() ||
    article.excerpt ||
    t("kudlz-care.article.default-description", "A KUDLZ Care guide for dog and cat parents.")
  return {
    title: { absolute: seo?.metaTitle?.trim() || `${article.title} | KUDLZ Care` },
    description,
    keywords: seo?.keywords || undefined,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || `/kudlz-care/${slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description,
      url: `/kudlz-care/${slug}`,
      images: [article.coverImageUrl || img("kudlz-care.article.cover", ARTICLE_HERO_FALLBACK)],
    },
  }
}

export default async function CareArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [articles, page, t, img] = await Promise.all([getArticles(), getLearnPage(), getPageCopy("kudlz-care"), getPageImage("kudlz-care")])
  const article = articles.find((a) => a.slug === slug)

  if (!article) notFound()

  const catalogue = await getCatalogue().catch((e): Product[] => {
    // Next signals "render dynamically" by throwing from the fetch — let that through.
    unstable_rethrow(e)
    return []
  })
  const products = relatedProducts(article, catalogue)

  const { html, headings } = article.content ? renderArticle(article.content) : { html: "", headings: [] }
  const minutes = readingTime(article.content)
  const showToc = headings.length >= 3

  const others = articles.filter((a) => a.slug !== slug)
  const moreArticles = [
    ...others.filter((a) => a.category && a.category === article.category),
    ...others.filter((a) => !a.category || a.category !== article.category),
  ].slice(0, 3)

  const species = inferSpecies(`${article.title} ${article.category ?? ""}`)
  const shopHref = species === "cat" ? "/cat" : "/dog"
  const cover = article.coverImageUrl || img("kudlz-care.article.cover", ARTICLE_HERO_FALLBACK)

  return (
    <div className="bg-kudlz-bg text-kudlz-ink">
      <JsonLd
        data={breadcrumbListSchema([
          { name: t("kudlz-care.home", "Home"), path: "/" },
          { name: t("kudlz-care.kudlz-care", "KUDLZ Care"), path: "/kudlz-care" },
          { name: article.title, path: `/kudlz-care/${slug}` },
        ])}
      />

      {/* ============ HEADER ============ */}
      <header className="kudlz-container pb-8 pt-6 md:pb-12 md:pt-8">
        <Breadcrumbs
          items={[
            { label: t("kudlz-care.home", "Home"), href: "/" },
            { label: t("kudlz-care.kudlz-care", "KUDLZ Care"), href: "/kudlz-care" },
            { label: article.title },
          ]}
        />

        <div className="mx-auto mt-6 max-w-[820px] text-center md:mt-10">
          {(article.category || minutes) && (
            <p className="flex flex-wrap items-center justify-center gap-x-2 text-[12px] font-bold uppercase tracking-[0.16em] text-kudlz-faint">
              {article.category && <span className="text-kudlz-coral-ink">{article.category}</span>}
              {article.category && minutes && <span aria-hidden="true">·</span>}
              {minutes && <span>{minutes}</span>}
            </p>
          )}

          <h1 className="kudlz-heading mt-4 text-[32px] leading-[1.08] tracking-[-0.025em] sm:text-[42px] md:text-[52px]">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mx-auto mt-5 max-w-[62ch] text-[16px] leading-7 text-kudlz-body md:text-[18px] md:leading-8">
              {article.excerpt}
            </p>
          )}
        </div>

        <div className="relative mx-auto mt-8 aspect-[3/2] max-w-[880px] overflow-hidden rounded-[24px] bg-kudlz-surface md:mt-12 md:rounded-[32px]">
          <Image
            src={cover}
            alt=""
            fill
            sizes="(min-width: 880px) 880px, 100vw"
            className="object-cover"
            unoptimized={/^https?:\/\//.test(cover)}
            priority
          />
        </div>
      </header>

      {/* ============ BODY ============ */}
      <div
        className={`kudlz-container pb-14 md:pb-20 ${
          showToc ? "lg:grid lg:grid-cols-[220px_minmax(0,720px)] lg:justify-center lg:gap-16" : ""
        }`}
      >
        {showToc && (
          <nav aria-label={t("kudlz-care.article.on-this-page", "On this page")} className="mb-8 lg:mb-0">
            <details className="group rounded-[18px] border border-kudlz-border bg-white p-4 lg:sticky lg:top-28 lg:border-0 lg:bg-transparent lg:p-0" open>
              <summary className="cursor-pointer list-none text-[12px] font-bold uppercase tracking-[0.16em] text-kudlz-faint lg:pointer-events-none">
                {t("kudlz-care.article.on-this-page", "On this page")}
              </summary>
              <ol className="mt-3 space-y-2 border-l border-kudlz-border">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="-ml-px block border-l border-transparent pl-4 text-[14.5px] leading-5 text-kudlz-muted hover:border-kudlz-primary hover:text-kudlz-primary"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
        )}

        <article className={showToc ? "" : "mx-auto max-w-[720px]"}>
          {html ? (
            <div className={PROSE} dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <p className="text-[16px] text-kudlz-faint">{t("kudlz-care.article.coming-soon", "The full guide is coming soon — check back later.")}</p>
          )}

          <aside className="mt-12 rounded-[20px] border border-kudlz-border bg-white p-5 text-[15px] leading-6 text-kudlz-muted md:p-6">
            <strong className="text-kudlz-ink">{t("kudlz-care.article.disclaimer-title", "General guidance, not a diagnosis.")}</strong>{" "}
            {t("kudlz-care.article.disclaimer", "Every pet is different. If your pet is unwell, has a medical condition or needs a diet change, speak to your veterinarian.")}
          </aside>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-kudlz-border pt-6 text-[15px] font-semibold">
            <Link href="/blog" className="text-kudlz-primary hover:underline">
              {t("kudlz-care.article.back-to-journal", "← Pet Care Journal")}
            </Link>
            <Link href="/kudlz-care" className="text-kudlz-primary hover:underline">
              {t("kudlz-care.article.explore", "Explore KUDLZ Care")}
            </Link>
          </div>
        </article>
      </div>

      {/* ============ PRODUCTS (food guides only) ============ */}
      {products.length > 0 && (
        <section aria-labelledby="article-products" className="border-t border-kudlz-border bg-white py-12 md:py-16">
          <div className="kudlz-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-kudlz-coral-ink">{t("kudlz-care.article.from-the-store", "From the store")}</p>
                <h2 id="article-products" className="kudlz-heading mt-2 text-[24px] tracking-[-0.02em] md:text-[30px]">
                  {t("kudlz-care.article.food-for", "Food for {pet}").replace("{pet}", species === "cat" ? t("kudlz-care.article.your-cat", "your cat") : species === "dog" ? t("kudlz-care.article.your-dog", "your dog") : t("kudlz-care.article.your-pet", "your pet"))}
                </h2>
              </div>
              <Link href={shopHref} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-kudlz-primary hover:underline">
                {t("kudlz-care.article.view-all", "View all")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard variant="reference" key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============ MORE GUIDES ============ */}
      {moreArticles.length > 0 && (
        <section aria-labelledby="more-guides" className="kudlz-container border-t border-kudlz-border py-12 md:py-16">
          <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-kudlz-coral-ink">
            {page?.relatedArticlesEyebrow || t("kudlz-care.article.keep-reading", "Keep reading")}
          </p>
          <h2 id="more-guides" className="kudlz-heading mt-2 text-[24px] tracking-[-0.02em] md:text-[30px]">
            {page?.relatedArticlesHeading || t("kudlz-care.article.more-guides", "More guides")}
          </h2>

          <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {moreArticles.map((related) => (
              <li key={related.slug}>
                <ArticleCard article={related} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
