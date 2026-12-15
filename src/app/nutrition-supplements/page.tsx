"use client"

// h1-check: expected 2 (a CMS heroTitle vs. the hardcoded fallback title are
// one ternary and never render together)

/**
 * ============================================================
 * KUDLZ — NUTRITION & SUPPLEMENTS
 * ============================================================
 *
 * A destination page for the supplements range, reachable from the main nav.
 *
 * Products: real Medusa products are used whenever the catalogue has anything
 * in the grooming-health category, so this page is not a dead end once the
 * store is seeded properly. Otherwise it shows Nutrition Page > sampleProducts
 * from Strapi (illustrative merchandising an editor can update), and when
 * Strapi has none, just the note explaining the range is being added. There
 * is no hardcoded fallback range: invented products with invented ratings
 * and discounts are exactly what this store must not show.
 *
 * The three focus areas (Joint Care, Digestion, Coat & Skin) deep-link into the
 * existing product filters rather than inventing a parallel taxonomy.
 */

import Image from "next/image"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import { Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { getCategory } from "@/lib/productFacets"
import ProductCard from "@/components/ProductCard"
import { getNutritionPage, type StrapiNutritionPage } from "@/lib/strapi"

import {
  ChevronRight,
  Shield,
  Star,
  Truck,
  Users,
  PawPrint,
} from "@/components/icons"
import { SERVICES_ENABLED, isServicesHref } from "@/lib/services"
import { usePageCopy, usePageImage } from "@/lib/useSiteContent"

/* ============================================================
   FOCUS AREAS
   ============================================================ */

const FOCUS_AREAS = [
  {
    id: "joint-care",
    title: "Joint Care",
    tagline: "Mobility & comfort",
    description:
      "Glucosamine, chondroitin and green-lipped mussel for ageing hips, large breeds and dogs recovering from injury.",
    image: "/images/breeds/german-shepherd.webp",
    accent: "#f2f3f8",
    href: "/products?sub=supplements&q=joint",
  },
  {
    id: "digestion",
    title: "Digestion",
    tagline: "Gut health & appetite",
    description:
      "Probiotics, prebiotics and digestive enzymes for sensitive stomachs, loose stools and fussy eaters.",
    image: "/images/blog/nutrition-guide.webp",
    accent: "#f2f3f8",
    href: "/products?sub=supplements&q=digestive",
  },
  {
    id: "coat-skin",
    title: "Coat & Skin",
    tagline: "Shine & itch relief",
    description:
      "Omega-3, biotin and fish-oil blends for dull coats, seasonal shedding and itchy, irritated skin.",
    image: "/images/blog/grooming-guide.webp",
    accent: "#f2f3f8",
    href: "/products?sub=supplements&q=coat",
  },
]

/** A Strapi sample card, as rendered. Sample listings carry no ratings. */
interface CuratedProduct {
  id: string
  name: string
  brand: string
  focus: string
  price: number
  image: string
  badge?: string
}

const ASSURANCES = [
  {
    Icon: Shield,
    title: "Vet-reviewed formulations",
    body: "Every supplement we stock is reviewed by a practising veterinarian before it reaches the shelf.",
  },
  {
    Icon: Users,
    title: "Guidance, not guesswork",
    body: "Not sure what your pet needs? Book a consult and get a plan built around their age and breed.",
  },
  {
    Icon: Truck,
    title: "Delivered across India",
    body: "Temperature-conscious packing, tracked dispatch and exchanges for damaged or incorrect items.",
  },
]

/** Maps the CMS assurance `icon` string (see seeded values: shield/users/truck) to a component. */
const ASSURANCE_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  users: Users,
  truck: Truck,
}

const FAQS = [
  {
    q: "When should I start my dog on a joint supplement?",
    a: "Large and giant breeds benefit from joint support from around four years, and earlier if there is a known hip or elbow issue. Small breeds usually need it later. A vet consult will give you a straight answer for your dog rather than a rule of thumb.",
  },
  {
    q: "Can I give my cat a dog supplement?",
    a: "No. Cats metabolise several common ingredients differently, and some, certain fish oils and any product containing added vitamin D, are dosed for a much larger animal. Always use a supplement labelled for cats.",
  },
  {
    q: "How long before I see a difference?",
    a: "Coat and skin supplements usually show in four to six weeks, digestion support within one to two, and joint support can take up to eight weeks. Consistency matters more than dose.",
  },
]

export default function NutritionSupplementsPage() {
  const t = usePageCopy("nutrition-supplements")
  const img = usePageImage("nutrition-supplements")
  // the built-in pictures, swappable in Page Text; Strapi's Nutrition Page pictures still come first
  const heroImage = img("nutrition-supplements.img-hero", "/images/hero/dog-cat-1.webp")
  const focusImage: Record<string, string> = {
    "joint-care": img("nutrition-supplements.img-joint-care", "/images/breeds/german-shepherd.webp"),
    digestion: img("nutrition-supplements.img-digestion", "/images/blog/nutrition-guide.webp"),
    "coat-skin": img("nutrition-supplements.img-coat-skin", "/images/blog/grooming-guide.webp"),
  }
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [nutritionPage, setNutritionPage] = useState<StrapiNutritionPage | null>(
    null
  )

  useEffect(() => {
    let cancelled = false

    loadCatalogue()
      .then((all) => {
        if (!cancelled) setProducts(all)
      })
      .catch(() => {
        if (!cancelled) setProducts([])
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    getNutritionPage()
      .then((page) => {
        if (!cancelled) setNutritionPage(page)
      })
      .catch(() => {
        if (!cancelled) setNutritionPage(null)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const focusAreas =
    nutritionPage?.focusAreas && nutritionPage.focusAreas.length > 0
      ? nutritionPage.focusAreas.map((area, index) => ({
          id: `${index}-${area.title}`,
          title: area.title,
          tagline: area.eyebrow || FOCUS_AREAS[index]?.tagline || "",
          description: area.description || FOCUS_AREAS[index]?.description || "",
          image: area.imageUrl || (FOCUS_AREAS[index] && focusImage[FOCUS_AREAS[index].id]) || FOCUS_AREAS[index]?.image,
          accent: FOCUS_AREAS[index]?.accent ?? "#f2f3f8",
          href: area.link || FOCUS_AREAS[index]?.href || "/products",
        }))
      : FOCUS_AREAS.map((area) => ({ ...area, image: focusImage[area.id] ?? area.image }))

  const assurances =
    nutritionPage?.assurances && nutritionPage.assurances.length > 0
      ? nutritionPage.assurances.map((item, index) => ({
          Icon:
            (item.icon && ASSURANCE_ICONS[item.icon]) ||
            ASSURANCES[index]?.Icon ||
            Shield,
          title: item.label,
          body: item.sub || "",
        }))
      : ASSURANCES

  const faqs =
    nutritionPage?.faqs && nutritionPage.faqs.length > 0
      ? nutritionPage.faqs.map((faq) => ({ q: faq.question, a: faq.answer }))
      : FAQS

  /*
   * The seeded catalogue's closest category to "supplements" is
   * grooming-health. Narrowing further on title keywords would make this page
   * empty on a catalogue that simply names things differently, and an empty
   * shelf is a worse answer than a slightly broad one.
   */
  const realSupplements = useMemo(
    () => products.filter((p) => getCategory(p) === "grooming-health").slice(0, 12),
    [products]
  )

  const showCurated = !isLoading && realSupplements.length === 0

  /*
   * The sample/illustrative cards themselves are CMS-managed (Nutrition Page >
   * sampleProducts), not just the copy around them — an editor can update
   * names, prices and photos without a code change. No ratings, review counts
   * or struck-through MRPs are shown on them: a sample listing has had no
   * customers, so any such figure would be invented.
   */
  const displayCurated: CuratedProduct[] = (nutritionPage?.sampleProducts ?? []).map(
    (p, index) => ({
      id: `${index}-${p.name}`,
      name: p.name,
      brand: p.brand || t("nutrition-supplements.sample-brand", "Kudlz Wellness"),
      focus: p.focus || "",
      price: p.price,
      image: p.imageUrl || heroImage,
      badge: p.badge,
    })
  )

  const sampleProductsNote =
    displayCurated.length === 0
      ? t("nutrition-supplements.range-coming", "The supplements range is being added to the catalogue. Live, orderable products appear here automatically once they are published in the store.")
      : nutritionPage?.sampleProductsNote ||
        t("nutrition-supplements.sample-note", "These are sample listings shown while the supplements range is being added to the catalogue. Live, orderable products appear here automatically once they are published in the store.")

  return (
    <div className="bg-kudlz-bg text-[#252672]">
      {/* ======================================================
          HERO
         ====================================================== */}

      <section className="border-b border-[#e6e7ef] bg-kudlz-bg">
        <div className="kudlz-container grid grid-cols-1 items-center gap-6 py-7 md:grid-cols-[1fr_0.9fr] md:py-10">
          <div>
            <nav
              aria-label={t("nutrition-supplements.breadcrumb", "Breadcrumb")}
              className="mb-4 flex items-center gap-1.5 text-[12px] text-[#7e7fab]"
            >
              <Link href="/" className="transition-colors hover:text-kudlz-primary">
                {t("nutrition-supplements.home", "Home")}
              </Link>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-[#3c3e81]">{t("nutrition-supplements.nutrition-supplements", "Nutrition & Supplements")}</span>
            </nav>

            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
              {nutritionPage?.heroEyebrow || "Nutrition & Supplements"}
            </p>

            {nutritionPage?.heroTitle ? (
              <h1 className="kudlz-heading mt-2 max-w-[560px] text-[36px] leading-[1.02] sm:text-[44px] md:text-[50px]">
                {nutritionPage.heroTitle}
              </h1>
            ) : (
              <h1 className="kudlz-heading mt-2 max-w-[560px] text-[36px] leading-[1.02] sm:text-[44px] md:text-[50px]">
                {t("nutrition-supplements.hero-title-1", "Support that works")}
                <br />
                {t("nutrition-supplements.hero-title-2", "from the inside out")}
              </h1>
            )}

            <p className="mt-5 max-w-[520px] text-[15px] leading-6 text-[#444586] md:text-[16px] md:leading-7">
              {nutritionPage?.heroSubtitle ||
                "Joints, digestion, coat and everyday immunity: vet-reviewed supplements matched to your pet's age, breed and appetite. No miracle claims, just the things that actually move the needle."}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={nutritionPage?.ctaLink || "#shop"}
                className="kudlz-button-primary min-w-[150px] gap-2"
              >
                <PawPrint className="h-[17px] w-[17px]" aria-hidden="true" />
                {nutritionPage?.ctaLabel || "Shop supplements"}
              </Link>

              {/* Hidden while it leads into service booking, which is
                  switched off until phase 2 (lib/services.ts). */}
              {(SERVICES_ENABLED ||
                !isServicesHref(nutritionPage?.secondaryCtaLink || "/services/vet-consultation")) && (
                <Link
                  href={nutritionPage?.secondaryCtaLink || "/services/vet-consultation"}
                  className="kudlz-button-secondary min-w-[150px] gap-2"
                >
                  {nutritionPage?.secondaryCtaLabel || "Ask a vet first"}
                </Link>
              )}
            </div>

            {/* Editor-entered only: no hardcoded rating or review count. */}
            {(nutritionPage?.trustLine || nutritionPage?.trustSubline) && (
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#5d5e96]">
                {nutritionPage?.trustLine && (
                  <span className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 text-[#ff7b00]" aria-hidden="true" />
                    {nutritionPage.trustLine}
                  </span>
                )}
                {nutritionPage?.trustSubline && (
                  <span className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-[#7374a4]" aria-hidden="true" />
                    {nutritionPage.trustSubline}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="relative flex min-h-[240px] items-end justify-center md:min-h-[340px]">
            <Image
              src={nutritionPage?.heroImageUrl || heroImage}
              unoptimized={(nutritionPage?.heroImageUrl || heroImage).startsWith("http")}
              alt=""
              width={900}
              height={760}
              priority
              sizes="(max-width: 768px) 100vw, 45vw"
              className="relative z-10 h-auto w-full max-w-[520px] object-contain object-bottom"
            />
          </div>
        </div>
      </section>

      <div className="kudlz-container">
        {/* ====================================================
            FOCUS AREAS
           ==================================================== */}

        <section className="mt-7 md:mt-10">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
              {nutritionPage?.focusAreasEyebrow || "Shop by concern"}
            </p>
            <h2 className="mt-1 font-display text-[23px] font-semibold tracking-[-0.025em] text-kudlz-primary md:text-[29px]">
              {nutritionPage?.focusAreasTitle || "Featured supplement categories"}
            </h2>
            <p className="mt-1.5 max-w-[540px] text-[13px] leading-5 text-[#616299] md:text-[14px]">
              {nutritionPage?.focusAreasIntro ||
                "Start with what you've noticed: stiffness on the stairs, a dull coat, a stomach that never quite settles."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {focusAreas.map((area) => (
              <Link
                key={area.id}
                href={area.href}
                className="group flex flex-col overflow-hidden rounded-[18px] border border-kudlz-border bg-white transition-all duration-200 hover:border-[#c6c7da] hover:shadow-[0_10px_28px_rgba(28,30,108,0.08)]"
              >
                <div
                  className="relative h-[170px] overflow-hidden"
                  style={{ backgroundColor: area.accent }}
                >
                  <Image
                    src={area.image ?? focusImage.digestion}
                    unoptimized={(area.image ?? focusImage.digestion).startsWith("http")}
                    alt=""
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8081ad]">
                    {area.tagline}
                  </p>

                  <h3 className="mt-1 font-display text-[19px] font-semibold text-kudlz-primary">
                    {area.title}
                  </h3>

                  <p className="mt-2 flex-1 text-[13.5px] leading-5 text-[#5f6097]">
                    {area.description}
                  </p>

                  <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-kudlz-primary">
                    {t("nutrition-supplements.shop-area", "Shop {name}").replace("{name}", area.title)}
                    <ChevronRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ====================================================
            PRODUCTS
           ==================================================== */}

        <section id="shop" className="mt-7 scroll-mt-24 md:mt-10">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
                {nutritionPage?.rangeSectionEyebrow || "The range"}
              </p>
              <h2 className="mt-1 font-display text-[23px] font-semibold tracking-[-0.025em] text-kudlz-primary md:text-[29px]">
                {nutritionPage?.rangeSectionTitle ||
                  "Supplements for everyday care"}
              </h2>
            </div>

            <Link
              href="/products?cat=grooming-health"
              className="hidden shrink-0 items-center gap-1 text-[13px] font-semibold text-kudlz-primary transition-opacity hover:opacity-70 sm:inline-flex"
            >
              {t("nutrition-supplements.view-all", "View all")}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 xl:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="aspect-[1/1.5] animate-pulse rounded-[16px] border border-[#e5e6ee] bg-[#f2f3f8]"
                />
              ))}
            </div>
          ) : showCurated ? (
            <>
              {displayCurated.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                {displayCurated.map((item) => {
                  return (
                    <article
                      key={item.id}
                      className="group flex gap-4 rounded-[18px] border border-kudlz-border bg-white p-4 transition-all duration-200 hover:border-[#c6c7da] hover:shadow-[0_8px_24px_rgba(28,30,108,0.06)]"
                    >
                      <div className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-[14px] bg-[#f2f3f8]">
                        <Image
                          src={item.image}
                          unoptimized={item.image.startsWith("http")}
                          alt={item.name}
                          fill
                          loading="lazy"
                          sizes="104px"
                          className="object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8081ad]">
                            {item.brand}
                          </p>

                          {item.badge && (
                            <span className="shrink-0 rounded-full bg-[#f2f3f8] px-2 py-[2px] text-[10px] font-semibold text-[#4c4d8b]">
                              {item.badge}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-1 text-[15px] font-semibold leading-5 text-kudlz-primary">
                          {item.name}
                        </h3>

                        <p className="mt-0.5 text-[12px] text-[#6e6fa1]">
                          {item.focus}
                        </p>

                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-[16px] font-bold text-kudlz-primary">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
              )}

              {/*
                Said plainly rather than hidden: these are illustrative cards,
                not orderable stock. Presenting them as buyable would put a
                customer through a checkout that cannot fulfil.
              */}
              <p className="mt-4 rounded-[12px] border border-dashed border-[#cecedf] bg-[#f2f3f8] px-4 py-3 text-[12.5px] leading-5 text-[#6e6fa1]">
                {sampleProductsNote}
              </p>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 xl:grid-cols-6">
              {realSupplements.map((product) => (
                <ProductCard variant="reference" key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* ====================================================
            ASSURANCES
           ==================================================== */}

        <section className="mt-7 md:mt-10">
          <div className="grid grid-cols-1 gap-4 rounded-[22px] border border-kudlz-border bg-kudlz-bg p-6 sm:grid-cols-3 md:p-8">
            {assurances.map(({ Icon, title, body }) => (
              <div key={title} className="flex flex-col gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white text-kudlz-primary">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>

                <h3 className="font-display text-[16px] font-semibold text-kudlz-primary">
                  {title}
                </h3>

                <p className="text-[13px] leading-5 text-[#5f6097]">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ====================================================
            FAQ
           ==================================================== */}

        <section className="mt-7 pb-8 md:mt-10 md:pb-12">
          <h2 className="font-display text-[23px] font-semibold tracking-[-0.025em] text-kudlz-primary md:text-[29px]">
            {nutritionPage?.faqSectionTitle || "Before you start"}
          </h2>

          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-[16px] border border-kudlz-border bg-white px-5 py-4 transition-colors open:border-[#c6c7da]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-semibold text-kudlz-primary marker:hidden">
                  {faq.q}
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#7d7eab] transition-transform duration-200 group-open:rotate-90"
                    aria-hidden="true"
                  />
                </summary>

                <p className="mt-3 text-[13.5px] leading-6 text-[#5f6097]">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
