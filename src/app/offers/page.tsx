import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { getOffersPage } from "@/lib/strapi"
import { pageMetadata } from "@/lib/seoMetadata"
import { getProducts, getProductsByHandles, searchProducts } from "@/lib/api"
import { ArrowRight } from "@/components/icons"
import CouponCodes from "@/components/offers/CouponCodes"
import CountdownTimer from "@/components/offers/CountdownTimer"
import FlashDealsGrid from "@/components/offers/FlashDealsGrid"
import HeroCouponChip from "@/components/offers/HeroCouponChip"
import OfferCampaignStrip from "@/components/offers/OfferCampaignStrip"
import OfferCampaignSection from "@/components/offers/OfferCampaignSection"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getOffersPage())?.seo
  return pageMetadata(seo, {
    title: "Offers and Deals",
    description:
      "See the current Kudlz offers, coupon codes and deals on food, treats and essentials for dogs and cats.",
    path: "/offers",
  })
}

export default async function OffersPage() {
  const page = await getOffersPage()

  const faqs = page?.faqs ?? []
  const campaigns = page?.offerCampaigns ?? []
  const campaignProducts = await Promise.all(
    campaigns.map(async (campaign) => {
      if (campaign.productTag) {
        const all = await getProducts()
        return all.filter((p) => p.tags?.some((t) => t.value === campaign.productTag)).slice(0, 5)
      }
      if (campaign.productHandles.length) return getProductsByHandles(campaign.productHandles)
      const results = await searchProducts(campaign.productSearchQuery || campaign.name, { limit: 5 })
      return results.products.slice(0, 5)
    }),
  )

  return (
    <div className="bg-kudlz-bg text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "Offers", path: "/offers" },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      <section className="px-4 pt-4 sm:px-8 lg:px-16">
        <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-kudlz-primary px-5 py-6 text-white sm:flex-row sm:items-center sm:px-8 sm:py-5">
          <div className="min-w-0">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">
              {page?.heroEyebrow || "KUDLZ PROMISE"}
            </div>
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">
              {page?.heroTitle || "2% extra off on your first order."}
            </h1>
            {page?.heroSubtitle && (
              <p className="mt-1 max-w-[48ch] text-xs text-white/75">{page.heroSubtitle}</p>
            )}
            {page?.heroCouponCode && <HeroCouponChip code={page.heroCouponCode} />}
            <Link
              href={campaigns.length ? `#${campaigns[0].slug}` : "#flash-deals"}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-kudlz-primary transition hover:bg-[#f2f3f8]"
            >
              {page?.heroCtaLabel || "Shop now"} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {page?.heroImageUrl && (
            <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-[34%]">
              <Image src={page.heroImageUrl} alt="" fill className="object-cover" unoptimized />
            </div>
          )}
        </div>
      </section>

      {campaigns.length > 0 && (
        <section className="py-5">
          <OfferCampaignStrip campaigns={campaigns} />
          {campaigns.map((campaign, i) => (
            <OfferCampaignSection
              key={campaign.slug}
              campaign={campaign}
              products={campaignProducts[i]}
            />
          ))}
        </section>
      )}

      <CouponCodes title={page?.couponsSectionTitle || "Coupon codes"} />

      {(page?.flashDeals.length ?? 0) > 0 && (
        <section id="flash-deals" className="px-4 py-10 sm:px-8 lg:px-16">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-semibold sm:text-2xl">
              {page?.flashDealsTitle || "Flash deals"}
            </h2>
            {/* Only a real, still-future end date — an expired one would
                sit at 00:00:00:00. */}
            {page?.flashDealsEndsAt &&
              new Date(page.flashDealsEndsAt).getTime() > Date.now() && (
              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-semibold text-[#5e5f97]">Ends in</span>
                <CountdownTimer target={page.flashDealsEndsAt} />
              </div>
            )}
          </div>
          <FlashDealsGrid deals={page!.flashDeals} />
        </section>
      )}

      <div className="px-4 sm:px-8 lg:px-16">
        <FaqSection title={page?.faqSectionTitle} faqs={faqs} />
      </div>
    </div>
  )
}
