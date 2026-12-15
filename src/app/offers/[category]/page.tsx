import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"

import { getCategoryOffer, getOffersPage } from "@/lib/strapi"
import { getProducts, type Product } from "@/lib/api"
import Breadcrumbs from "@/components/products/Breadcrumbs"

/** The offer's "Shop" button searches products for the category name; the page is only worth showing while that finds something. */
const hasProducts = (products: Product[], category: string) => {
  const needle = category.trim().toLowerCase()
  if (!needle) return false
  return products.some((product) =>
    [product.title, product.subtitle, ...(product.categories ?? []).map((c) => c.name)]
      .some((text) => typeof text === "string" && text.toLowerCase().includes(needle)),
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category } = await params
  const offer = await getCategoryOffer(category)
  if (!offer) return {}

  return {
    title: `${offer.discountLabel} ${offer.category} offers`,
    description: offer.heroNote || `${offer.discountLabel} on ${offer.category} at Kudlz.`,
    alternates: { canonical: `/offers/${category}` },
  }
}

export default async function CategoryOffersPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  const [offer, page, products] = await Promise.all([getCategoryOffer(category), getOffersPage(), getProducts().catch(() => null)])

  if (!offer) notFound()
  // No active products for this offer: drop the page (and its card below) rather than show an empty one.
  // If the catalogue could not be loaded, keep everything rather than hide offers on a hiccup.
  if (products && !hasProducts(products, offer.category)) notFound()

  const otherCategories = (page?.categoryOffers ?? []).filter(
    (c) => c.slug !== offer.slug && (!products || hasProducts(products, c.category)),
  )

  return (
    <div className="bg-kudlz-bg text-[#252672]">
      <div className="px-[var(--kudlz-gutter)] pt-5">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Offers", href: "/offers" },
            { label: offer.category },
          ]}
        />
      </div>

      <section className="px-[var(--kudlz-gutter)] pt-5">
        <div className="offer-category-hero flex flex-col items-start justify-between gap-6 rounded-3xl bg-kudlz-surface px-6 py-8 sm:flex-row sm:items-center sm:px-10">
          <div>
            <div className="mb-2 text-[13.5px] font-bold uppercase tracking-wide text-kudlz-primary">
              Category deal
            </div>
            <h1 className="text-[26px] font-semibold sm:text-[32px]">
              {offer.discountLabel} {offer.category}
            </h1>
            {offer.heroNote && (
              <p className="mt-1.5 text-[14.5px] text-[#5e5f97]">{offer.heroNote}</p>
            )}
          </div>
          {offer.imageUrl && (
            <div className="relative h-28 w-44 shrink-0 overflow-hidden rounded-xl">
              <Image src={offer.imageUrl} alt={offer.category} fill className="object-cover" unoptimized />
            </div>
          )}
        </div>
      </section>

      <section className="px-[var(--kudlz-gutter)] py-7">
        <Link
          href={`/products?q=${encodeURIComponent(offer.category)}`}
          className="inline-flex items-center gap-2 rounded-xl bg-kudlz-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Shop {offer.category}
        </Link>
      </section>

      {otherCategories.length > 0 && (
        <section className="px-[var(--kudlz-gutter)] pb-10">
          <h3 className="mb-4 text-base font-semibold">Other offer categories</h3>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                href={`/offers/${c.slug}`}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#f2f3f8] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#5e5f97] hover:border-kudlz-primary hover:text-[#252672]"
              >
                {c.category} · {c.discountLabel}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export const dynamicParams = true
