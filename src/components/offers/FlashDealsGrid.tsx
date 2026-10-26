"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"

import { Product, searchProducts } from "@/lib/api"
import { formatProductMrp, formatProductPrice } from "@/components/ProductCard"
import { getCheapestVariant, getMrp } from "@/lib/productFacets"
import type { StrapiFlashDeal } from "@/lib/strapi"

export default function FlashDealsGrid({ deals }: { deals: StrapiFlashDeal[] }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all(deals.map((deal) => searchProducts(deal.productSearchQuery, { limit: 1 })))
      .then((results) => {
        if (cancelled) return
        const unique = new Map<string, Product>()
        results.forEach((result) => result.products.forEach((product) => unique.set(product.id, product)))
        setProducts([...unique.values()])
      })
      .finally(() => {
        if (!cancelled) setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [deals])

  if (!loaded) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[1/1.5] animate-pulse rounded-[16px] border border-[#e5e6ee] bg-[#f2f3f8]" />
        ))}
      </div>
    )
  }

  if (products.length === 0) {
    return <p className="text-sm text-[#7e7fab]">No flash deals right now — check back soon.</p>
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {products.map((product) => {
        const mrp = formatProductMrp(product)
        const calc = getCheapestVariant(product)?.calculated_price?.calculated_amount
        const original = getMrp(product) ?? 0
        const selling = Number(calc ?? 0)
        const pct = original > selling && original > 0 ? Math.round((1 - selling / original) * 100) : 0
        return (
          <Link
            key={product.id}
            href={`/product/${product.handle}`}
            className="group relative flex flex-col overflow-hidden rounded-[16px] border border-[#f2f3f8] bg-white"
          >
            {pct > 0 && (
              <span className="absolute left-2 top-2 z-10 rounded-lg bg-[#7d7eab] px-2.5 py-1 text-[11px] font-bold text-white">
                -{pct}%
              </span>
            )}
            <div className="relative aspect-square w-full overflow-hidden bg-[#f2f3f8]">
              {product.thumbnail && (
                <Image
                  src={product.thumbnail}
                  alt={product.title}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                />
              )}
            </div>
            <div className="p-3">
              <p className="line-clamp-2 text-[12.5px] font-medium text-[#252672]">{product.title}</p>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-[13px] font-bold text-kudlz-primary">{formatProductPrice(product)}</span>
                {mrp && <span className="text-[11px] text-[#7e7fab] line-through">{mrp}</span>}
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
