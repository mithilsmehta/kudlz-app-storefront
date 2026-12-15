// h1-check: expected 3 (the static category, static subcategory and live
// category views are separate components; exactly one renders per request)

import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"

import { getCategorySeo } from "@/lib/strapi"
import {
  CATEGORY_LANDING_PAGES,
  SUBCATEGORY_LANDING_PAGES,
  dedupeBySlug,
  findCategoryLandingPage,
  findSubcategoryLandingPage,
  siblingSubcategories,
  type CategoryLandingPage,
  type SubcategoryLandingPage,
} from "@/lib/taxonomy"
import {
  liveCategoryProducts,
  loadTaxonomyCategoryProducts,
  resolveLiveCategory,
  type LiveCategoryPage,
} from "@/lib/liveCategoryPages"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import CategoryProducts from "@/components/category/CategoryProducts"
import ProductCard from "@/components/ProductCard"
import JsonLd from "@/components/seo/JsonLd"
import SeoContent from "@/components/seo/SeoContent"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import { ArrowRight, PawPrint } from "@/components/icons"
import { LISTING_GRID } from "@/components/category/listingGrid"

/**
 * A category with no species in its name ("Dresses & Frocks") sits in both the
 * Dogs and the Cats menu, and its page holds a section per pet. Each menu links
 * it with ?pet=, so opening it from Cats shows the cats section alone instead
 * of leading with dogs. Absent, unknown, or a pet the page has no section
 * for: every section, as before.
 */
type PetScope = "dogs" | "cats" | null

const parsePetScope = (value: string | string[] | undefined): PetScope =>
  value === "dogs" || value === "cats" ? value : null

const scopePets = <T,>(pets: T[], petOf: (entry: T) => string, scope: PetScope): T[] => {
  if (!scope) return pets
  const scoped = pets.filter((entry) => petOf(entry) === scope)
  return scoped.length ? scoped : pets
}

/** Carries the pet on to the page's own links (subcategory chips, breadcrumbs). */
const withPet = (href: string, scope: PetScope) => (scope ? `${href}?pet=${scope}` : href)

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>
  searchParams: Promise<{ pet?: string | string[] }>
}) {
  const { path } = await params
  const scope = parsePetScope((await searchParams).pet)

  if (path.length === 1) {
    const [slug] = path

    const staticEntry = findCategoryLandingPage(slug)
    if (staticEntry) await redirectToLiveCategory(staticEntry.pets, path)
    if (staticEntry) return <StaticCategoryPage slug={slug} entry={staticEntry} scope={scope} />

    const live = await resolveLiveCategory(slug)
    if (live) return <LiveCategoryPageView live={live} scope={scope} />

    notFound()
  }

  if (path.length === 2) {
    const [slug, itemSlug] = path
    const entry = findSubcategoryLandingPage(slug, itemSlug)
    if (!entry) notFound()
    await redirectToLiveCategory(entry.pets, path)
    return <StaticSubcategoryPage slug={slug} itemSlug={itemSlug} entry={entry} scope={scope} />
  }

  notFound()
}

/**
 * ============================================================
 * /category/[...path] — TWO CATALOGUES, ONE URL SPACE
 * ============================================================
 *
 * The mega menu's subcategory links come from one of two places, and this
 * route serves both under the same /category/ prefix rather than splitting
 * the URL space by data source:
 *
 *   STATIC  — lib/taxonomy.ts's CATEGORY_LANDING_PAGES / SUBCATEGORY_LANDING_
 *             PAGES, the hardcoded mega-menu taxonomy. Known entirely at
 *             build time, so these are prerendered — a single path segment
 *             for a column ("Dog Food"), two for a leaf item ("Dog Food" ›
 *             "Dry Food"). See CATEGORY LANDING REGISTRY / SUBCATEGORY
 *             LANDING REGISTRY in lib/taxonomy.ts for why it's shaped that
 *             way (mainly: item names repeat across categories and pets).
 *
 *   LIVE    — a storefront's own Medusa category tree (lib/categoryMenu.ts),
 *             which the mega menu prefers over the static taxonomy whenever
 *             the backend offers one, and which goes a level deeper in
 *             places ("Dry Food" › "Adult" / "Puppy & Starter") than the
 *             taxonomy models. Every node's `handle` is already a single,
 *             globally-unique, pre-namespaced string regardless of depth
 *             ("kudlz-catalogue-dog-dry-food-puppy-starter"), so every live
 *             page is ONE path segment — there's no ambiguity with the
 *             static two-segment shape, which is reserved for taxonomy
 *             leaves alone. See lib/liveCategoryPages.ts.
 *
 * A one-segment path tries the static registry first, then the live tree.
 * A two-segment path is always a static leaf — live pages never need two,
 * so anything else 404s. The static branch is prerendered (generateStatic
 * Params); the live branch can't be (it's per-storefront runtime catalogue
 * data), so `dynamicParams = true` renders it on first request and caches
 * it after, the same fallback lib/shop-by-need/[slug] already relies on for
 * a CMS-only breed.
 */

/**
 * A legacy taxonomy URL 301s to the live category the menu uses for it, when
 * one exists (QA BUG-005): /category/dog-treats-chews → /category/dogs-dog-treats-chews.
 * Called from generateMetadata too, which resolves before streaming starts, so
 * crawlers get a real 308 rather than a client-side redirect.
 */
async function redirectToLiveCategory(pets: { pet: "dogs" | "cats" }[], path: string[]) {
  for (const { pet } of pets) {
    const handle = `${pet}-${path.join("-")}`
    if ((await resolveLiveCategory(handle, false))?.inMenu) permanentRedirect(`/category/${handle}`)
  }
}

const composeSeoHandle = (categorySlug: string, itemSlug: string) => `${categorySlug}-${itemSlug}`

/**
 * The meta title, description and keywords of /category/dog and /category/cat come from
 * the Category SEO entries "category-dog" and "category-cat": the "dog" and "cat" entries
 * belong to /dog and /cat, which have their own SEO. Intro copy and FAQs still use "dog"/"cat".
 */
const metaSeoHandle = (slug: string) => (slug === "dog" || slug === "cat" ? `category-${slug}` : slug)

/* Unknown paths 404 here as well as in the page. loading.tsx makes the page
   stream, and a notFound() thrown after streaming starts can only send 200;
   metadata resolves first (always, for crawlers), so this keeps the real
   404 status. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>
}): Promise<Metadata> {
  const { path } = await params

  if (path.length === 1) {
    const [slug] = path

    const staticEntry = findCategoryLandingPage(slug)
    if (staticEntry) {
      await redirectToLiveCategory(staticEntry.pets, path)
      const categorySeo = await getCategorySeo(metaSeoHandle(slug))
      const seo = categorySeo?.seo
      const petLabel =
        staticEntry.pets.length === 1
          ? staticEntry.pets[0].pet === "dogs"
            ? "Dogs"
            : "Cats"
          : "Dogs & Cats"

      return {
        title: seo?.metaTitle ? { absolute: seo.metaTitle } : `${staticEntry.name} for ${petLabel} | Kudlz`,
        description:
          seo?.metaDescription ||
          `Shop ${staticEntry.name.toLowerCase()} for ${petLabel.toLowerCase()}: curated picks across every brand Kudlz stocks, with reviews and fast delivery.`,
        keywords: seo?.keywords,
        robots: seo?.noIndex ? { index: false, follow: false } : undefined,
        alternates: { canonical: seo?.canonicalUrl || `/category/${slug}` },
        openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
      }
    }

    const live = await resolveLiveCategory(slug, false)
    if (live) {
      const categorySeo = await getCategorySeo(metaSeoHandle(slug))
      const seo = categorySeo?.seo
      const petLabel = live.node.pets.length === 1 ? (live.node.pets[0] === "dogs" ? "Dogs" : "Cats") : "Dogs & Cats"

      return {
        title: seo?.metaTitle ? { absolute: seo.metaTitle } : `${live.node.name} for ${petLabel} | Kudlz`,
        description:
          seo?.metaDescription ||
          `Shop ${live.node.name.toLowerCase()} for ${petLabel.toLowerCase()}: curated picks across every brand Kudlz stocks, with reviews and fast delivery.`,
        keywords: seo?.keywords,
        // A category the channel has nothing in is reachable (links stay valid) but not indexed.
        robots: seo?.noIndex || !live.inMenu ? { index: false, follow: true } : undefined,
        alternates: { canonical: seo?.canonicalUrl || `/category/${slug}` },
        openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
      }
    }

    notFound()
  }

  if (path.length === 2) {
    const [slug, itemSlug] = path
    const entry = findSubcategoryLandingPage(slug, itemSlug)
    if (!entry) notFound()
    await redirectToLiveCategory(entry.pets, path)

    const categorySeo = await getCategorySeo(composeSeoHandle(slug, itemSlug))
    const seo = categorySeo?.seo
    const petLabel =
      entry.pets.length === 1 ? (entry.pets[0].pet === "dogs" ? "Dogs" : "Cats") : "Dogs & Cats"

    return {
      title: seo?.metaTitle ? { absolute: seo.metaTitle } : `${entry.name} for ${petLabel} | Kudlz`,
      description:
        seo?.metaDescription ||
        `Shop ${entry.name.toLowerCase()} for ${petLabel.toLowerCase()}: part of our ${entry.categoryName.toLowerCase()} range, with reviews and fast delivery.`,
      keywords: seo?.keywords,
      robots: seo?.noIndex ? { index: false, follow: false } : undefined,
      alternates: { canonical: seo?.canonicalUrl || `/category/${slug}/${itemSlug}` },
      openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
    }
  }

  notFound()
}

export function generateStaticParams() {
  return [
    ...CATEGORY_LANDING_PAGES.map((c) => ({ path: [c.slug] })),
    ...SUBCATEGORY_LANDING_PAGES.map((p) => ({ path: [p.categorySlug, p.slug] })),
  ]
}

/* The live branch is per-storefront catalogue data — it can't be listed
   above, so an unlisted path still has to render rather than 404. */
export const dynamicParams = true

/* ============================================================
   STATIC CATEGORY — one taxonomy column ("Dog Food", ...)
   ============================================================ */

async function StaticCategoryPage({
  slug,
  entry,
  scope,
}: {
  slug: string
  entry: CategoryLandingPage
  scope: PetScope
}) {
  const pets = scopePets(entry.pets, (p) => p.pet, scope)
  const [categorySeo, productsByPet] = await Promise.all([
    getCategorySeo(slug),
    Promise.all(pets.map(({ pet, category }) =>
      loadTaxonomyCategoryProducts(category.items.map((item) => item.slug), pet),
    )),
  ])
  const faqs = categorySeo?.faqs ?? []
  // Nothing in stock under this category: remove the page instead of showing it empty.
  if (productsByPet.every((list) => list.length === 0)) notFound()

  return (
    <div className="bg-[var(--kudlz-bg)] pb-4">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: entry.name, path: `/category/${slug}` },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />

      <div className="kudlz-container pt-5">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: entry.name }]} />
      </div>

      <section className="page-intro border-b border-[#f2f3f8] bg-[#f2f3f8] py-8 md:py-10">
        <div className="kudlz-container">
          <h1
            className="text-[clamp(28px,4.2vw,42px)] font-semibold leading-[1.05] text-kudlz-primary"
            style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
          >
            {entry.name}
          </h1>

          {categorySeo?.heroIntro ? (
            <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-[#8283ae]">
              {categorySeo.heroIntro}
            </p>
          ) : (
            <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-[#8283ae]">
              Everything under {entry.name.toLowerCase()}
              {pets.length === 1
                ? ` for ${pets[0].pet === "dogs" ? "dogs" : "cats"}`
                : " for dogs and cats"}
              , picked from every brand Kudlz stocks.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {dedupeBySlug(pets.flatMap(({ category }) => category.items)).map((item) => (
              <Link prefetch={false}
                key={item.slug}
                href={withPet(`/category/${slug}/${item.slug}`, scope)}
                className="rounded-full border border-[#dddee9] bg-white px-4 py-2 text-[14px] font-semibold text-kudlz-primary transition-colors hover:border-kudlz-primary"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {pets.map(({ pet, category }, index) => (
        <section key={pet} className="kudlz-container kudlz-section">
          {pets.length > 1 && (
            <h2
              className="mb-5 text-[19px] font-semibold text-kudlz-primary md:text-[22px]"
              style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
            >
              {entry.name} for {pet === "dogs" ? "Dogs" : "Cats"}
            </h2>
          )}
          <CategoryProducts
            pet={pet}
            itemSlugs={category.items.map((i) => i.slug)}
            label={category.category}
            products={productsByPet[index]}
          />
        </section>
      ))}

      <BackToCatalogue />

      <SeoContent content={categorySeo?.seoContent} />
      <FaqSection faqs={faqs} />
    </div>
  )
}

/* ============================================================
   STATIC SUBCATEGORY — one leaf taxonomy item ("Puppy Food", ...)
   ============================================================ */

async function StaticSubcategoryPage({
  slug,
  itemSlug,
  entry,
  scope,
}: {
  slug: string
  itemSlug: string
  entry: SubcategoryLandingPage
  scope: PetScope
}) {
  const pets = scopePets(entry.pets, (p) => p.pet, scope)
  const parentCategory = findCategoryLandingPage(slug)
  const siblings = siblingSubcategories(entry).slice(0, 10)

  const [categorySeo, productsByPet] = await Promise.all([
    getCategorySeo(composeSeoHandle(slug, itemSlug)),
    Promise.all(pets.map(({ pet, item }) =>
      loadTaxonomyCategoryProducts([item.slug], pet),
    )),
  ])
  const faqs = categorySeo?.faqs ?? []
  if (productsByPet.every((list) => list.length === 0)) notFound()

  return (
    <div className="bg-[var(--kudlz-bg)] pb-4">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: entry.categoryName, path: `/category/${slug}` },
            { name: entry.name, path: `/category/${slug}/${itemSlug}` },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />

      <div className="kudlz-container pt-5">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: entry.categoryName, href: withPet(`/category/${slug}`, scope) },
            { label: entry.name },
          ]}
        />
      </div>

      <section className="border-b border-[#f2f3f8] bg-[#f2f3f8] py-8 md:py-10">
        <div className="kudlz-container">
          <h1
            className="text-[clamp(28px,4.2vw,42px)] font-semibold leading-[1.05] text-kudlz-primary"
            style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
          >
            {entry.name}
          </h1>

          {categorySeo?.heroIntro ? (
            <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-[#8283ae]">
              {categorySeo.heroIntro}
            </p>
          ) : (
            <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-[#8283ae]">
              Part of {parentCategory?.name ?? entry.categoryName}
              {pets.length === 1
                ? ` for ${pets[0].pet === "dogs" ? "dogs" : "cats"}`
                : " for dogs and cats"}
              , picked from every brand Kudlz stocks.
            </p>
          )}
        </div>
      </section>

      {pets.map(({ pet, item }, index) => (
        <section key={pet} className="kudlz-container kudlz-section">
          {pets.length > 1 && (
            <h2
              className="mb-5 text-[19px] font-semibold text-kudlz-primary md:text-[22px]"
              style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
            >
              {entry.name} for {pet === "dogs" ? "Dogs" : "Cats"}
            </h2>
          )}
          <CategoryProducts pet={pet} itemSlugs={[item.slug]} label={entry.name} products={productsByPet[index]} />
        </section>
      ))}

      {siblings.length > 0 && (
        <section className="kudlz-container kudlz-section border-t border-[#f2f3f8]">
          <h2 className="text-[16px] font-semibold text-kudlz-primary md:text-[18px]">
            Other {entry.categoryName.toLowerCase()}
          </h2>

          <div className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {siblings.map((sibling) => (
              <Link prefetch={false}
                key={sibling.slug}
                href={`/category/${slug}/${sibling.slug}`}
                className="flex shrink-0 items-center rounded-[14px] border border-[#dddee9] bg-white px-4 py-3 text-[14px] font-semibold text-kudlz-primary transition hover:border-kudlz-primary hover:bg-[#f2f3f8]"
              >
                {sibling.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="kudlz-container kudlz-section border-t border-[#f2f3f8]">
        <div className="flex flex-col items-start gap-4 rounded-[20px] bg-kudlz-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2
              className="text-[19px] font-semibold md:text-[22px]"
              style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
            >
              Looking for something else?
            </h2>
            <p className="mt-1.5 max-w-[56ch] text-[14px] leading-relaxed text-white/80">
              Browse all of {entry.categoryName.toLowerCase()}, or the whole
              catalogue with filters for price, brand and rating.
            </p>
          </div>
          <Link prefetch={false}
            href={`/category/${slug}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-white px-5 py-3 text-[14.5px] font-semibold text-kudlz-primary transition hover:bg-white/90"
          >
            All {entry.categoryName}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <SeoContent content={categorySeo?.seoContent} />
      <FaqSection faqs={faqs} />
    </div>
  )
}

/* ============================================================
   LIVE CATEGORY — one Medusa tree node, any depth
   ============================================================ */

async function LiveCategoryPageView({ live, scope }: { live: LiveCategoryPage; scope: PetScope }) {
  const { node, ancestors } = live
  const pets = scopePets(node.pets, (pet) => pet, scope)

  const categorySeo = await getCategorySeo(node.handle)
  const faqs = categorySeo?.faqs ?? []

  const petLabel = pets.length === 1 ? (pets[0] === "dogs" ? "Dogs" : "Cats") : "Dogs & Cats"

  // Nothing in stock for the pet(s) shown: remove the page instead of showing "Nothing stocked here yet".
  if (pets.every((pet) => liveCategoryProducts(live, pet).length === 0)) notFound()
  // A subcategory the channel's menu counts as empty is not offered as a shortcut.
  const subtotal = (n: typeof node): number => n.count + n.children.reduce((sum, c) => sum + subtotal(c), 0)
  const visibleChildren = live.inMenu ? node.children.filter((child) => subtotal(child) > 0) : node.children

  const crumbTrail = [
    { name: "Home", path: "/" },
    ...ancestors.map((a) => ({ name: a.name, path: `/category/${a.handle}` })),
    { name: node.name, path: `/category/${node.handle}` },
  ]

  return (
    <div className="bg-[var(--kudlz-bg)] pb-4">
      <JsonLd
        data={[
          breadcrumbListSchema(crumbTrail),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />

      <div className="kudlz-container pt-5">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            ...ancestors.map((a) => ({ label: a.name, href: withPet(`/category/${a.handle}`, scope) })),
            { label: node.name },
          ]}
        />
      </div>

      <section className="border-b border-[#f2f3f8] bg-[#f2f3f8] py-8 md:py-10">
        <div className="kudlz-container">
          <h1
            className="text-[clamp(28px,4.2vw,42px)] font-semibold leading-[1.05] text-kudlz-primary"
            style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
          >
            {node.name}
          </h1>

          <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-[#8283ae]">
            {categorySeo?.heroIntro ||
              `Everything under ${node.name.toLowerCase()} for ${petLabel.toLowerCase()}, picked from every brand Kudlz stocks.`}
          </p>

          {visibleChildren.length > 0 && (
            <nav aria-label={`${node.name} subcategories`} className="mt-6 flex flex-wrap gap-2.5">
              {visibleChildren.map((child) => (
                <Link prefetch={false}
                  key={child.handle}
                  href={withPet(`/category/${child.handle}`, scope)}
                  className="rounded-full border border-[#dddee9] bg-white px-4 py-2.5 text-[14px] font-semibold text-kudlz-primary transition-colors hover:border-kudlz-primary hover:bg-[#f2f3f8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a6b9e]"
                >
                  {child.name}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>

      {pets.map((pet) => {
        const products = liveCategoryProducts(live, pet)

        return (
          <section key={pet} className="kudlz-container kudlz-section">
            {pets.length > 1 && (
              <h2
                className="mb-5 text-[19px] font-semibold text-kudlz-primary md:text-[22px]"
                style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
              >
                {node.name} for {pet === "dogs" ? "Dogs" : "Cats"}
              </h2>
            )}

            {products.length === 0 ? (
              <div className="rounded-[18px] border border-[#f2f3f8] bg-[#f2f3f8] p-8 text-center sm:p-10">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f3f8] text-[#6a6b9e]">
                  <PawPrint className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-[16px] font-semibold text-kudlz-primary">Nothing stocked here yet</p>
                <p className="mx-auto mt-2 max-w-[52ch] text-[14px] leading-relaxed text-[#8283ae]">
                  We haven&apos;t brought in products for {node.name.toLowerCase()} so far.
                  The full {pet === "dogs" ? "dog" : "cat"} range is still worth a look.
                </p>
                <Link prefetch={false} href={`/products?pet=${pet}`} className="kudlz-button-primary mt-5">
                  Browse all {pet === "dogs" ? "dog" : "cat"} products
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div>
                <div className={LISTING_GRID}>
                  {products.slice(0, 12).map((product) => (
                    <ProductCard variant="reference" key={product.id} product={product} pet={pet} />
                  ))}
                </div>

                <div className="mt-6 flex justify-center">
                  <Link prefetch={false}
                    href={`/products?pet=${pet}&c=${encodeURIComponent(node.handle)}`}
                    className="flex items-center gap-2 rounded-full border border-kudlz-primary px-6 py-2.5 text-sm font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-primary hover:text-white"
                  >
                    Browse &amp; filter all {node.name.toLowerCase()}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </section>
        )
      })}

      <BackToCatalogue />

      <SeoContent content={categorySeo?.seoContent} />
      <FaqSection faqs={faqs} />
    </div>
  )
}

function BackToCatalogue() {
  return (
    <section className="kudlz-container kudlz-section border-t border-[#f2f3f8]">
      <div className="flex flex-col items-start gap-4 rounded-[20px] bg-kudlz-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2
            className="text-[19px] font-semibold md:text-[22px]"
            style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
          >
            Looking for something else?
          </h2>
          <p className="mt-1.5 max-w-[56ch] text-[14px] leading-relaxed text-white/80">
            Browse the whole catalogue with filters for price, brand, rating and
            category.
          </p>
        </div>
        <Link prefetch={false}
          href="/products"
          className="inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-white px-5 py-3 text-[14.5px] font-semibold text-kudlz-primary transition hover:bg-white/90"
        >
          Browse &amp; filter
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
