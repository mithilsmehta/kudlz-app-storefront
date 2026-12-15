"use client"

import { useEffect, useMemo, useState } from "react"

import { getMenuCatalogue, type Product } from "@/lib/api"
import {
  DEPARTMENT_HERO_IMAGE,
  menuStages,
  resolveBreeds,
  resolveMenuFeature,
  type DepartmentPet,
} from "@/lib/petMenu"
import { brandMatcher } from "@/lib/brandStats"
import { getPetTypes } from "@/lib/productFacets"
import type { TaxonomyCategory } from "@/lib/taxonomy"
import { megaMenuHref, type NavItem } from "@/lib/useNavLinks"
import { usePageCopy, usePetPage } from "@/lib/useSiteContent"

/** The menu's slim catalogue (getMenuCatalogue): one request per page load, however often the menu opens. */
function useMenuCatalogue(): { products: Product[]; state: "loading" | "ready" } {
  const [products, setProducts] = useState<Product[]>([])
  const [state, setState] = useState<"loading" | "ready">("loading")

  useEffect(() => {
    let cancelled = false
    void getMenuCatalogue().then((all) => {
      if (cancelled) return
      setProducts(all)
      setState("ready")
    })
    return () => {
      cancelled = true
    }
  }, [])

  return { products, state }
}

/** Columns the menu draws its own way instead of as a list of category links. */
const SPECIAL_COLUMNS = new Set(["shop-by-breed", "popular-brands"])

/**
 * Everything a Dogs or Cats menu shows, for the desktop mega menu and the
 * phone's drill-in panel alike, so the two can differ in layout only.
 *
 *   categories  the nav item's own columns — the live Medusa tree
 *   brands      Strapi popularBrands, else the menu's Popular Brands column,
 *               narrowed to brands the live catalogue lists for this pet
 *   breeds      Strapi breedGrid, else the breed registry (lib/petMenu)
 *   stages      life stages, linked to their listings
 *   feature     Strapi megaMenuFeature, else null (no card)
 */
export function usePetMenu(item: NavItem) {
  const pet = item.pet as DepartmentPet
  const cms = usePetPage(pet)
  const t = usePageCopy("site")
  const { products, state } = useMenuCatalogue()

  return useMemo(() => {
    const menu = item.menu ?? []
    const categories: TaxonomyCategory[] = menu.filter((c) => !SPECIAL_COLUMNS.has(c.slug))
    const brandColumn = menu.find((c) => c.slug === "popular-brands")

    const listed =
      cms && cms.popularBrands.length > 0
        ? cms.popularBrands.map((b) => ({ label: b.label, href: b.url }))
        : (brandColumn?.items ?? []).map((entry) => ({
            label: entry.name,
            href: megaMenuHref(pet, brandColumn!, entry),
          }))

    // Only brands with a listed product for this pet. Hidden while loading so
    // unavailable ones never flash in; an empty or failed catalogue shows the
    // full list, as lib/liveBrands.ts does, so an outage can't blank the menu.
    let brands = listed
    if (state === "loading") brands = []
    else if (products.length > 0) {
      const match = brandMatcher(listed.map((b) => ({ ...b, name: b.label })))
      const live = new Set<string>()
      for (const product of products) {
        if (!getPetTypes(product).includes(pet)) continue
        const brand = match(product)
        if (brand) live.add(brand.label)
      }
      brands = listed.filter((b) => live.has(b.label))
    }

    return {
      pet,
      label: item.label,
      href: item.href,
      heroImage: cms?.heroImageUrl || DEPARTMENT_HERO_IMAGE[pet],
      categories,
      brands,
      breeds: resolveBreeds(pet, cms),
      // names and ages from Strapi (Page Text "Header & footer", site.menu-stage.<pet>.<id>)
      stages: menuStages(pet).map((s) => ({ ...s, label: t(`site.menu-stage.${pet}.${s.id}`, s.label), ageRange: t(`site.menu-stage.${pet}.${s.id}.age`, s.ageRange) })),
      feature: resolveMenuFeature(cms),
    }
  }, [item, pet, cms, products, state, t])
}

export type PetMenuData = ReturnType<typeof usePetMenu>
