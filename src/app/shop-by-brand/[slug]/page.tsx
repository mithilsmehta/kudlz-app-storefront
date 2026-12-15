import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { getCategorySeo, getPageCopy } from "@/lib/strapi"
import { getLiveBrandPage } from "@/lib/liveBrands"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import {
  ArrowRight,
  CheckCircle,
  ChevronRight,
  MapPin,
  PawPrint,
  // RefreshCw, — see the hidden "7-day easy returns" row below
  Shield,
  Sparkles,
  Truck,
} from "@/components/icons"
import BrandBanner from "@/components/brands/BrandBanner"
import BrandLogo from "@/components/brands/BrandLogo"
import BrandProducts from "@/components/brands/BrandProducts"
import JsonLd from "@/components/seo/JsonLd"
import SeoContent from "@/components/seo/SeoContent"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

export async function generateStaticParams() {
  // Only brands with products listed. A brand that gains its first product
  // later is rendered on demand (dynamicParams stays at its default, true).
  const page = await getLiveBrandPage()
  return page.brands.map((brand) => ({ slug: brand.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const brand = (await getLiveBrandPage()).brands.find((b) => b.slug === slug)
  if (!brand) return {}

  const [categorySeo, t] = await Promise.all([getCategorySeo(slug), getPageCopy("shop-by-brand")])
  const seo = categorySeo?.seo

  return {
    title: seo?.metaTitle ? { absolute: seo.metaTitle } : t("shop-by-brand.meta-title", "{brand} | Shop by Brand | Kudlz").replace("{brand}", brand.name),
    description: seo?.metaDescription || (brand.description || t("shop-by-brand.meta-description", "Shop {brand} for your pet at Kudlz.").replace("{brand}", brand.name)).slice(0, 180),
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || `/shop-by-brand/${slug}` },
    openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
  }
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [brandPage, categorySeo, t] = await Promise.all([getLiveBrandPage(), getCategorySeo(slug), getPageCopy("shop-by-brand")])
  // Hidden brands (nothing listed in Medusa right now) have no page either.
  const brand = brandPage.brands.find((b) => b.slug === slug)
  if (!brand) notFound()

  // Already sorted by how much each brand has listed; two rows of six at most.
  const otherBrands = brandPage.brands.filter((b) => b.slug !== brand.slug).slice(0, 12)
  const faqs = categorySeo?.faqs ?? []
  const petsLabel = brand.pets.map((p) => (p === "dog" ? t("shop-by-brand.dogs", "dogs") : t("shop-by-brand.cats", "cats"))).join(" & ")

  return (
    <div className="bg-kudlz-bg text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: t("shop-by-brand.home", "Home"), path: "/" },
            { name: brandPage.pageTitle || t("shop-by-brand.crumb", "Shop by Brand"), path: "/shop-by-brand" },
            { name: brand.name, path: `/shop-by-brand/${slug}` },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      <div className="kudlz-container pt-4">
        <Breadcrumbs
          items={[
            { label: t("shop-by-brand.home", "Home"), href: "/" },
            { label: brandPage.pageTitle || t("shop-by-brand.crumb", "Shop by Brand"), href: "/shop-by-brand" },
            { label: brand.name },
          ]}
        />
      </div>

      {/* ======================================================
          HERO — the generated brand banner, then the brand card

          The whole banner jumps to the product grid below.
      ====================================================== */}
      <section className="kudlz-container pt-3 md:pt-4">
        {/* Every brand gets the same generated banner: its logo, sampled
            colours and its own product photos (the supplied creatives are no
            longer used here). */}
        <BrandBanner brand={brand} products={brandPage.productsBySlug?.[brand.slug] ?? []} t={t} />

        <div className="brand-detail-hero relative overflow-hidden rounded-[20px] border border-[#f2f3f8] bg-white shadow-[0_18px_40px_-24px_rgba(24,26,105,0.35)]">
          {/* 3px rule in the brand colour — decorative, echoes the logo. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px]"
            style={{ backgroundColor: brand.accent ?? "#00025a" }}
          />

          <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-7 md:p-7">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#e7e8f0] text-xl font-bold uppercase tracking-tight text-[#5e5f97] md:h-28 md:w-28"
              style={{ backgroundColor: "#ffffff" }}
            >
              <BrandLogo brand={brand} sizes="(min-width: 768px) 112px, 80px" className="p-3 md:p-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h1 className="kudlz-heading text-[28px] leading-tight md:text-[34px]">
                  {brand.name}
                </h1>
                {brand.badge && (
                  <span className="rounded-full bg-kudlz-surface px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-kudlz-primary">
                    {brand.badge}
                  </span>
                )}
              </div>
              {/* The tagline carries the brand's own colour, sampled from its
                  banner and darkened where needed to clear WCAG AA on white. */}
              {brand.tagline && (
                <p
                  className="mt-1 text-[16px] font-semibold md:text-[16px]"
                  style={{ color: brand.accent ?? "#00025a" }}
                >
                  {brand.tagline}
                </p>
              )}
              {brand.description && (
                <p className="mt-2 max-w-[70ch] text-[15.5px] leading-relaxed text-[#5e5f97] md:text-[16px]">
                  {brand.description}
                </p>
              )}

              {/* Each chip only where the fact is known — logo-set brands
                  arrive without an origin or a confirmed range. */}
              <ul className="mt-3.5 flex flex-wrap gap-2" aria-label={t("shop-by-brand.about-brand", "About {brand}").replace("{brand}", brand.name)}>
                {brand.origin && (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f3f8] px-3 py-1.5 text-[13.5px] font-semibold text-kudlz-primary">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("shop-by-brand.made-in", "Made in {origin}").replace("{origin}", brand.origin)}
                  </li>
                )}
                {petsLabel && (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f3f8] px-3 py-1.5 text-[13.5px] font-semibold text-kudlz-primary">
                    <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("shop-by-brand.for-pets", "For {pets}").replace("{pets}", petsLabel)}
                  </li>
                )}
                {brand.specialty && brand.specialty !== brand.tagline && (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f3f8] px-3 py-1.5 text-[13.5px] font-semibold text-kudlz-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {brand.specialty}
                  </li>
                )}
              </ul>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
              <a href="#brand-products" className="kudlz-button-primary">
                {t("shop-by-brand.shop-all", "Shop all products")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/shop-by-brand" className="kudlz-button-secondary">
                {t("shop-by-brand.all-brands", "All brands")}
              </Link>
            </div>
          </div>

          {/* Why buy this brand here — one quiet row along the card's foot. */}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#f2f3f8] bg-[#f2f3f8] px-5 py-3.5 md:grid-cols-3 md:px-7">
            {[
              { icon: Shield, label: t("shop-by-brand.genuine", "100% genuine {brand}").replace("{brand}", brand.name) },
              { icon: Truck, label: t("shop-by-brand.free-delivery", "Free delivery above ₹999") },
              // Hidden along with the product page's "7-day returns"; re-enable together.
              // { icon: RefreshCw, label: "7-day easy returns" },
              { icon: CheckCircle, label: t("shop-by-brand.secure-checkout", "Secure checkout") },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-[13.5px] font-medium text-[#33357b]">
                <Icon className="h-4 w-4 shrink-0 text-[var(--kudlz-green)]" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ======================================================
          PRODUCTS
      ====================================================== */}
      <section id="brand-products" className="kudlz-container scroll-mt-24 pt-7 md:pt-9">
        <BrandProducts key={brand.slug} brandSlug={brand.slug} brandName={brand.name} products={brandPage.productsBySlug?.[brand.slug] ?? null} />
      </section>

      {/* ======================================================
          MORE BRANDS — a swipe rail on phones, a grid from lg
      ====================================================== */}
      {otherBrands.length > 0 && (
        <section className="kudlz-container pb-8 pt-9 md:pb-10 md:pt-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="kudlz-heading text-[20px] leading-tight sm:text-[22px]">
              {t("shop-by-brand.more-brands", "More brands to explore")}
            </h2>
            <Link
              href="/shop-by-brand"
              className="flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[var(--kudlz-orange)] hover:underline"
            >
              {t("shop-by-brand.view-all", "View all")}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-6 lg:gap-4">
            {otherBrands.map((b) => (
              <li key={b.slug} className="w-[168px] shrink-0 snap-start md:w-auto">
                <Link
                  href={`/shop-by-brand/${b.slug}`}
                  className="
                    group flex h-full flex-col items-center rounded-[18px] border border-[#f2f3f8] bg-white p-4 text-center
                    transition-all duration-200 ease-out
                    hover:-translate-y-0.5 hover:border-[#d3d4e3] hover:shadow-[0_14px_30px_-16px_rgba(24,26,105,0.25)]
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2
                    motion-reduce:transition-none motion-reduce:hover:translate-y-0
                  "
                >
                  <span className="flex h-20 w-full items-center justify-center overflow-hidden rounded-xl bg-white">
                    <BrandLogo brand={b} sizes="140px" className="p-1" />
                  </span>
                  <span className="kudlz-heading mt-3 text-[16px] leading-tight">{b.name}</span>
                  <span className="mt-auto flex items-center gap-1 pt-2.5 text-[13px] font-semibold text-kudlz-primary">
                    {t("shop-by-brand.explore", "Explore")}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <SeoContent content={categorySeo?.seoContent} />
      <FaqSection faqs={faqs} />
    </div>
  )
}

export const dynamicParams = true
