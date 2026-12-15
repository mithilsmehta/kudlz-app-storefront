"use client"

import Link from "next/link"

import type { Product } from "@/lib/api"
import ProductCard from "@/components/ProductCard"
import { ArrowRight, PawPrint } from "@/components/icons"
import { LISTING_GRID } from "@/components/category/listingGrid"

export default function CategoryProducts({
  pet,
  itemSlugs,
  label,
  products,
}: {
  pet: "dogs" | "cats"
  itemSlugs: string[]
  label: string
  products: Product[]
}) {
  const matches = products
  const browseHref = `/products?pet=${pet}&sub=${itemSlugs.join(",")}`

  if (matches.length === 0) {
    return (
      <div className="rounded-[18px] border border-[#f2f3f8] bg-[#f2f3f8] p-8 text-center sm:p-10">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f3f8] text-[#6a6b9e]">
          <PawPrint className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-[16px] font-semibold text-kudlz-primary">Nothing stocked here yet</p>
        <p className="mx-auto mt-2 max-w-[52ch] text-[14px] leading-relaxed text-[#8283ae]">
          We haven&apos;t brought in products for {label.toLowerCase()} so far. The full {pet === "dogs" ? "dog" : "cat"} range is still worth a look.
        </p>
        <Link prefetch={false} href={`/products?pet=${pet}`} className="kudlz-button-primary mt-5">
          Browse all {pet === "dogs" ? "dog" : "cat"} products
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className={LISTING_GRID}>
        {matches.slice(0, 20).map((product) => <ProductCard variant="reference" key={product.id} product={product} pet={pet} />)}
      </div>
      <div className="mt-6 flex justify-center">
        <Link prefetch={false}
          href={browseHref}
          className="flex items-center gap-2 rounded-full border border-kudlz-primary px-6 py-2.5 text-sm font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-primary hover:text-white"
        >
          Browse &amp; filter all {label.toLowerCase()}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
