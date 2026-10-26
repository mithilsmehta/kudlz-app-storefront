"use client"

import { useMemo, useState } from "react"
import { BRAND_FILTERS, type Brand, type BrandCategory, type PetKind } from "@/lib/brands"
import type { BrandStats } from "@/lib/brandStats"
import { Search, X } from "@/components/icons"
import BrandTile from "@/components/brands/BrandTile"
import styles from "@/components/products/ShopIndex.module.css"

type PetFilter = "all" | PetKind
const PET_OPTIONS: { id: PetFilter; label: string }[] = [
  { id: "all", label: "All pets" }, { id: "dog", label: "Dogs" }, { id: "cat", label: "Cats" },
]
const CATEGORY_CHIPS = BRAND_FILTERS.filter(
  (chip): chip is { id: BrandCategory; label: string } => chip.id !== "all" && chip.id !== "dog" && chip.id !== "cat",
)

export default function BrandDirectory({ brands, stats, productCount, images = {} }: {
  brands: Brand[]
  stats: Record<string, BrandStats>
  productCount: number
  images?: Record<string, string>
}) {
  const [query, setQuery] = useState("")
  const [pet, setPet] = useState<PetFilter>("all")
  const [category, setCategory] = useState<BrandCategory | null>(null)
  const trimmed = query.trim().toLowerCase()
  const filtering = trimmed !== "" || pet !== "all" || category !== null
  const statFor = (brand: Brand): BrandStats => stats[brand.slug] ?? { count: 0, pets: brand.pets, categories: brand.categories }
  const chips = useMemo(() => CATEGORY_CHIPS.filter((chip) => brands.some((brand) => brand.categories.includes(chip.id))), [brands])
  const results = useMemo(() => brands.filter((brand) => {
    if (pet !== "all" && !brand.pets.includes(pet)) return false
    if (category && !brand.categories.includes(category)) return false
    return !trimmed || [brand.name, brand.tagline, brand.specialty, brand.origin ?? "", ...brand.categories, ...brand.pets].join(" ").toLowerCase().includes(trimmed)
  }), [brands, pet, category, trimmed])
  const productsShown = filtering ? results.reduce((count, brand) => count + statFor(brand).count, 0) : productCount
  const reset = () => { setQuery(""); setPet("all"); setCategory(null) }

  return (
    <>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search aria-hidden="true" />
          <input type="search" placeholder="Search brands" aria-label="Search brands" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && <button type="button" aria-label="Clear search" className={styles.clear} onClick={() => setQuery("")}><X size={16} aria-hidden="true" /></button>}
        </label>
        <div className={styles.chips} role="group" aria-label="Filter brands by pet">
          {PET_OPTIONS.map(({ id, label }) => <button key={id} type="button" className={styles.chip} aria-pressed={pet === id} onClick={() => setPet(id)}>{label}</button>)}
        </div>
      </div>
      {chips.length > 0 && (
        <details className={styles.moreFilters}>
          <summary>{category ? "More filters · 1 selected" : "More filters"}</summary>
          <div className={styles.chips} role="group" aria-label="Filter brands by category">
            {chips.map((chip) => <button key={chip.id} type="button" className={styles.chip} aria-pressed={category === chip.id} onClick={() => setCategory(category === chip.id ? null : chip.id)}>{chip.label}</button>)}
          </div>
        </details>
      )}
      <p className={styles.brandCount} role="status">{results.length} brands{productsShown > 0 ? " · " + productsShown + " products online" : ""}</p>
      {results.length ? (
        <ul className={styles.brandGrid} aria-label="Brands">
          {results.map((brand) => <li key={brand.slug}><BrandTile brand={brand} stats={statFor(brand)} image={images[brand.slug]} /></li>)}
        </ul>
      ) : (
        <div className={styles.empty}>
          <p>No brand matches {query ? "“" + query.trim() + "”" : "these filters"}.</p>
          <p>Try another name or pet.</p>
          <button type="button" onClick={reset} className={styles.button}>Clear filters</button>
        </div>
      )}
    </>
  )
}
