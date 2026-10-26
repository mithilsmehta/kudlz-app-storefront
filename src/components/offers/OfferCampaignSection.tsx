"use client"

import Link from "next/link"
import { useMemo, useState } from "react"

import type { Product } from "@/lib/api"
import type { StrapiOfferCampaign } from "@/lib/strapi"

import { ChevronRight } from "@/components/icons"
import ProductGrid from "@/components/products/ProductGrid"
import QuickViewModal from "@/components/products/QuickViewModal"

/**
 * `metadata.petType` is a string or string[] of "dogs"/"cats" — written either
 * by the seed/import catalogue directly, or derived at fetch time by
 * withDerivedFacets() from the product's category chain (see
 * lib/categoryFacets.ts). Same shape the /products filters already read.
 */
function productHasPetType(product: Product, petType: "dogs" | "cats"): boolean {
  const value = (product.metadata as Record<string, unknown> | null)?.petType
  if (Array.isArray(value)) return value.includes(petType)
  return value === petType
}

/**
 * One named campaign's product row on /offers (e.g. "Mega Offer"): heading,
 * discount badge, a "View all" link, and the curated product grid. Products
 * are resolved server-side (via getProductsByHandles) and handed down —
 * mirrors ProductShowcase's split between data-fetching and rendering.
 *
 * The DOG/CAT toggle only appears when the campaign's own products actually
 * span both — a single-species campaign (e.g. an all-dog Royal Canin row)
 * has nothing to toggle between, so it stays hidden rather than showing an
 * empty second tab.
 */
export default function OfferCampaignSection({
  campaign,
  products,
}: {
  campaign: StrapiOfferCampaign
  products: Product[]
}) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [petFilter, setPetFilter] = useState<"dogs" | "cats" | null>(null)

  const { hasDogs, hasCats } = useMemo(
    () => ({
      hasDogs: products.some((p) => productHasPetType(p, "dogs")),
      hasCats: products.some((p) => productHasPetType(p, "cats")),
    }),
    [products],
  )
  const showPetToggle = hasDogs && hasCats

  const visibleProducts = useMemo(() => {
    if (!petFilter) return products
    return products.filter((p) => productHasPetType(p, petFilter))
  }, [products, petFilter])

  const viewAllHref =
    campaign.viewAllHref || `/products?q=${encodeURIComponent(campaign.name)}`

  return (
    <section id={campaign.slug} className="scroll-mt-20 px-4 py-5 sm:px-8 lg:px-16">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold sm:text-lg">{campaign.name}</h2>
          {campaign.discountLabel && (
            <span className="ml-2 inline-block rounded-md bg-kudlz-surface px-1.5 py-0.5 align-middle text-[9px] font-bold uppercase tracking-wide text-[var(--kudlz-orange)]">
              {campaign.discountLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {showPetToggle && (
            <div className="flex overflow-hidden rounded-full border border-[#f2f3f8] text-[10px] font-semibold uppercase tracking-wide">
              <button
                type="button"
                onClick={() => setPetFilter((cur) => (cur === "dogs" ? null : "dogs"))}
                className={`px-2.5 py-1 transition ${
                  petFilter === "dogs"
                    ? "bg-kudlz-primary text-white"
                    : "bg-white text-[#5e5f97] hover:bg-kudlz-bg"
                }`}
              >
                Dog
              </button>
              <button
                type="button"
                onClick={() => setPetFilter((cur) => (cur === "cats" ? null : "cats"))}
                className={`px-2.5 py-1 transition ${
                  petFilter === "cats"
                    ? "bg-kudlz-primary text-white"
                    : "bg-white text-[#5e5f97] hover:bg-kudlz-bg"
                }`}
              >
                Cat
              </button>
            </div>
          )}

          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[var(--kudlz-orange)] transition-opacity hover:opacity-75"
          >
            View all
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        {visibleProducts.length ? (
          <div className="min-w-[680px]">
            <ProductGrid products={visibleProducts} onQuickView={setQuickViewProduct} columns={5} compact />
          </div>
        ) : (
          <p className="py-4 text-sm text-[#7e7fab]">No products are available in this offer right now.</p>
        )}
      </div>

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </section>
  )
}
