"use client"
import { useMemo } from "react"
import { useCatalogue } from "@/lib/useCatalogue"
import { fromLive } from "@/components/profile-design/lib/catalog"
import { PRODUCTS, type P } from "./lib/products"

const archived = new Map(PRODUCTS.map(product => [product.id, product]))

export function useStoreProducts(): P[] {
  const { products, state } = useCatalogue()
  return useMemo(() => {
    if (state !== "ready" || !products.length) return PRODUCTS
    return products.flatMap(product => {
      const live = fromLive(product)
      if (!live) return []
      const reference = archived.get(live.id)
      return [{ ...live, c: [...new Set([...live.c, ...(reference?.c ?? [])])] }]
    })
  }, [products, state])
}
