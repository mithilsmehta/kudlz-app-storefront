"use client"
import { useMemo } from "react"
import type { MenuCategory } from "@/lib/api"
import { useCatalogue } from "@/lib/useCatalogue"
import { useMenuCategories } from "@/lib/useSiteContent"
import { fromLive } from "@/components/profile-design/lib/catalog"
import { PRODUCTS, type P } from "@/lib/products"

const archived = new Map(PRODUCTS.map(product => [product.id, product]))

export type StoreProducts = {
  products: P[]
  /** False until the live catalogue has answered; the page shows placeholders until then, never the archive. */
  ready: boolean
  /** Product handle → the handles of the Medusa categories it is filed under. */
  categories: Map<string, string[]>
}

/** A category and every category above it, nearest first. */
const lineage = (id: string, byId: Map<string, MenuCategory>): MenuCategory[] => {
  const out: MenuCategory[] = []
  for (let c = byId.get(id); c && out.length < 8; c = c.parent_category_id ? byId.get(c.parent_category_id) : undefined) out.push(c)
  return out
}

export function useStoreProducts(): StoreProducts {
  const { products, state } = useCatalogue()
  const tree = useMenuCategories()
  return useMemo(() => {
    const categories = new Map<string, string[]>()
    if (state !== "ready") return { products: [], ready: state === "error", categories }
    const byId = new Map((tree ?? []).map(c => [c.id, c]))
    const list = products.flatMap(product => {
      const live = fromLive(product)
      if (!live) return []
      const reference = archived.get(live.id)
      const filed = (product.categories ?? []).map(c => lineage(c.id, byId))
      categories.set(live.id, filed.flatMap(line => line.map(c => c.handle)))
      // Parent names ("Cat Treats", "Grooming & Hygiene") join the leaf names, so name-based matching sees the whole branch.
      const names = filed.flatMap(line => line.map(c => c.name))
      // A product with no pet tag still belongs to the pet whose top-level category ("Cat", "Dog") it is filed under.
      const roots = filed.map(line => line[line.length - 1]?.name ?? "")
      const pet = live.pet.length ? live.pet : [
        ...(roots.some(n => /\bdogs?\b/i.test(n)) ? ["dog"] : []),
        ...(roots.some(n => /\bcats?\b/i.test(n)) ? ["cat"] : []),
      ]
      return [{ ...live, pet, c: [...new Set([...live.c, ...names, ...(reference?.c ?? [])])] }]
    })
    return { products: list, ready: true, categories }
  }, [products, state, tree])
}
