import type { Metadata } from "next"
import type { ReactNode } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { getBreedPage, getShopByBreedPage, getCategorySeo } from "@/lib/strapi"
import BreedGuide from "@/components/breed/BreedGuide"
import BreedHero from "@/components/breed/BreedHero"
import BreedRails from "@/components/breed/BreedRails"
import { DEPARTMENT_THEME } from "@/components/pet-department/theme"
import JsonLd from "@/components/seo/JsonLd"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import { ArrowRight } from "@/components/icons"
import { BREED_PROFILES } from "@/lib/breeds"
import { BREED_GUIDES } from "@/lib/breedGuides"

/**
 * ============================================================
 * BREED PAGE — ONE COMPONENT, EVERY BREED
 * ============================================================
 *
 * There is no per-breed page component and there must not be one: everything
 * that differs between a Golden Retriever and a Persian is data, either in
 * lib/breeds.ts or laid over it from Strapi. Adding a breed means adding a
 * registry entry (and optionally a CMS entry) — never a file under app/.
 *
 * It wears the Shop by Need directory's look (.kudlz-breed): navy ink, white
 * cards and coral accents. The species' --dept-* palette is still set because
 * BreedGuide reads it.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [breed, categorySeo] = await Promise.all([getBreedPage(slug), getCategorySeo(slug)])
  if (!breed) return {}

  const seo = categorySeo?.seo

  return {
    title: seo?.metaTitle || `${breed.name}: Food, Treats & Care | Kudlz`,
    description: seo?.metaDescription || breed.heroBody.slice(0, 180),
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || `/shop-by-need/${slug}` },
    openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
  }
}

/**
 * Pre-rendered at build time for every registry breed; `dynamicParams` keeps a
 * CMS-only breed working without a rebuild.
 */
export function generateStaticParams() {
  return BREED_PROFILES.map((b) => ({ slug: b.slug }))
}

export const dynamicParams = true

const CARD =
  "rounded-[20px] bg-white shadow-[0_8px_28px_-12px_rgba(0,2,90,0.18)] ring-1 ring-[rgba(0,2,90,0.04)]"

const NAV_LINK =
  "flex items-center gap-3 rounded-[14px] px-4 py-3 transition-colors hover:bg-[var(--breed-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--breed-green)]"
const NAV_LABEL = "block text-[11px] text-[var(--kudlz-muted)]"
const NAV_NAME = "block truncate text-[14px] font-bold text-[var(--breed-ink)]"

/** Numbered section heading, the same pattern as the directory's species headings. */
function Heading({ index, id, title, children }: { index: number; id: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-5 md:mb-6">
      <h2 id={id} className="flex items-baseline gap-2.5 text-[22px] font-bold leading-tight text-[var(--breed-ink)] md:text-[28px]">
        <span aria-hidden="true" className="text-[11px] font-bold text-[var(--kudlz-coral)]">
          {String(index).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <p className="mt-1 pl-[26px] text-[13px] text-[var(--kudlz-muted)]">{children}</p>
    </div>
  )
}

export default async function BreedDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [breed, page, categorySeo] = await Promise.all([
    getBreedPage(slug),
    getShopByBreedPage(),
    getCategorySeo(slug),
  ])

  if (!breed) notFound()

  // Prev / next walk the whole directory and wrap, so every breed has both.
  const at = page.breeds.findIndex((b) => b.slug === breed.slug)
  const count = page.breeds.length
  const prevBreed = at >= 0 && count > 1 ? page.breeds[(at - 1 + count) % count] : undefined
  const nextBreed = at >= 0 && count > 1 ? page.breeds[(at + 1) % count] : undefined

  // A Strapi entry for this slug wins; the bundled breed guide fills any gap.
  const guide = BREED_GUIDES[breed.slug]
  const guideContent = categorySeo?.seoContent || guide?.content
  const faqs = categorySeo?.faqs?.length ? categorySeo.faqs : guide?.faqs ?? []

  /* Chapters are numbered in page order, skipping any this breed has nothing for. */
  let chapter = 0
  const next = () => ++chapter
  const watchIndex = breed.healthFocus.length > 0 ? next() : 0
  const shelfIndex = next()
  const guideIndex = guideContent?.trim() ? next() : 0
  const faqIndex = faqs.length > 0 ? next() : 0

  const theme = DEPARTMENT_THEME[breed.species === "dog" ? "dogs" : "cats"]

  return (
    <div style={theme} className="kudlz-breed bg-white pb-16 md:pb-24">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "Shop by Need", path: "/shop-by-need" },
            { name: breed.name, path: `/shop-by-need/${slug}` },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />

      <BreedHero breed={breed} />

      {/* ======================================================
          WHAT TO WATCH FOR
      ====================================================== */}
      {watchIndex > 0 && (
        <section aria-labelledby="breed-watch" className="kudlz-container mt-12 md:mt-16">
          <Heading index={watchIndex} id="breed-watch" title="What to watch for">
            Breed tendencies, not diagnoses. Anything persistent is a conversation with your vet first.
          </Heading>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
            {breed.healthFocus.map((note, i) => (
              <article key={note.title} className={`${CARD} p-5 md:p-6`}>
                <span aria-hidden="true" className="text-[11px] font-bold tabular-nums text-[var(--kudlz-coral)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 text-[16px] font-bold leading-tight text-[var(--breed-ink)] md:text-[17px]">
                  {note.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--kudlz-muted)]">{note.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ======================================================
          THE SHELF
      ====================================================== */}
      <section
        id="breed-products"
        aria-labelledby="breed-shelf"
        className="kudlz-container mt-12 scroll-mt-44 md:mt-16"
      >
        <Heading index={shelfIndex} id="breed-shelf" title={`Picked for the ${breed.name}`}>
          Chosen with this breed&apos;s size, coat and appetite in mind, from what we stock today.
        </Heading>
        <BreedRails breed={breed} />
      </section>

      {/* ======================================================
          GUIDE + FAQS
      ====================================================== */}
      <BreedGuide
        breedName={breed.name}
        content={guideContent}
        faqs={faqs}
        guideIndex={guideIndex}
        faqIndex={faqIndex}
      />

      {/* ======================================================
          PREVIOUS / ALL / NEXT
      ====================================================== */}
      {prevBreed && nextBreed && (
        <nav aria-label="More breeds" className="kudlz-container mt-12 md:mt-16">
          <div className={`${CARD} grid grid-cols-2 items-center gap-y-1 p-2 md:grid-cols-3`}>
            <Link href={`/shop-by-need/${prevBreed.slug}`} className={`${NAV_LINK} justify-start`}>
              <ArrowRight className="h-4 w-4 shrink-0 rotate-180 text-[var(--kudlz-coral)]" aria-hidden="true" />
              <span className="min-w-0">
                <span className={NAV_LABEL}>Previous breed</span>
                <span className={NAV_NAME}>{prevBreed.name}</span>
              </span>
            </Link>
            <Link
              href="/shop-by-need"
              className={`${NAV_LINK} order-last col-span-2 justify-center text-center md:order-none md:col-span-1`}
            >
              <span>
                <span className={NAV_LABEL}>All breeds</span>
                <span className={NAV_NAME}>Shop by need</span>
              </span>
            </Link>
            <Link href={`/shop-by-need/${nextBreed.slug}`} className={`${NAV_LINK} justify-end text-right`}>
              <span className="min-w-0">
                <span className={NAV_LABEL}>Next breed</span>
                <span className={NAV_NAME}>{nextBreed.name}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--kudlz-coral)]" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </div>
  )
}
