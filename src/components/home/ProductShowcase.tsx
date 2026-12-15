"use client"

/**
 * ============================================================
 * KUDLZ — SHOP SECTION (HOMEPAGE)
 * ============================================================
 *
 * "Shop for dogs / cats": the catalogue for one pet with aisle chips, a small
 * filter rail (life stage, brand, price), an in-section search, sort and
 * pagination — so a shopper can narrow down and add to bag without leaving
 * the homepage.
 *
 * Cards are the listing's own ProductGrid/ProductCard, so pricing, wishlist,
 * quick add and quick view behave exactly as on /products. All filtering is
 * client-side over the catalogue the page already loaded; nothing is fetched
 * here.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import PetTypeSwitch from "@/components/products/PetTypeSwitch"

import { Product } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import {
  getBrand,
  getCheapestPrice,
  getPetTypes,
  type PetType,
} from "@/lib/productFacets"
import { getTagValues } from "@/lib/productTags"
import { compareTitles } from "@/lib/productTitle"

import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
} from "@/components/icons"

import ProductGrid from "@/components/products/ProductGrid"
import QuickViewModal from "@/components/products/QuickViewModal"

const PAGE_SIZE = 12
const MAX_CHIPS = 6
const MAX_BRANDS = 6

const PET_ROOTS = new Set(["dogs", "cats"])

const PRICE_BANDS = [
  { id: "under-500", label: "Under ₹500", min: 0, max: 500 },
  { id: "500-1000", label: "₹500 to ₹1,000", min: 500, max: 1000 },
  { id: "1000-2000", label: "₹1,000 to ₹2,000", min: 1000, max: 2000 },
  { id: "over-2000", label: "Over ₹2,000", min: 2000, max: Infinity },
] as const

const SORTS = [
  { id: "popular", label: "Popular" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name-asc", label: "Name: A to Z" },
  { id: "name-desc", label: "Name: Z to A" },
] as const
type SortId = (typeof SORTS)[number]["id"]

type Stage = "young" | "adult" | "senior"

const stageOf = (product: Product): Stage[] =>
  getTagValues(product, "life-stage").flatMap((v): Stage[] =>
    v === "puppy" || v === "kitten" || v === "baby"
      ? ["young"]
      : v === "adult" || v === "senior"
        ? [v]
        : [],
  )

/**
 * The product's aisles: its categories sitting directly under the Dogs/Cats
 * root. Products also carry deeper levels (Dog Clothing › Kurtas) and other
 * trees (Pet Fashion); counting those too would repeat one aisle under three names.
 */
const aislesOf = (product: Product): string[] => {
  const cats = product.categories ?? []
  const roots = new Set(
    cats
      .filter(
        (c) => !c.parent_category_id && PET_ROOTS.has(c.name.toLowerCase()),
      )
      .map((c) => c.id),
  )
  return [
    ...new Set(
      cats
        .filter((c) => c.parent_category_id && roots.has(c.parent_category_id))
        .map((c) => c.name),
    ),
  ]
}

const priceOf = (product: Product) => getCheapestPrice(product) ?? 0

/** 1 2 … 11, keeping the current page and its neighbors visible. */
function pageList(current: number, total: number): (number | "gap")[] {
  const keep = new Set([1, total, current - 1, current, current + 1])
  const out: (number | "gap")[] = []
  for (let p = 1; p <= total; p++) {
    if (!keep.has(p)) continue
    if (out.length && p - (out[out.length - 1] as number) > 1) out.push("gap")
    out.push(p)
  }
  return out
}

const countBy = <T,>(items: Product[], keys: (p: Product) => T[]) => {
  const counts = new Map<T, number>()
  for (const p of items)
    for (const k of keys(p)) counts.set(k, (counts.get(k) ?? 0) + 1)
  return counts
}

interface ProductShowcaseProps {
  products: Product[]
  /** The Dog / Cat switch (PetThemeSwitch) choice: the pet the section opens on. */
  pet?: PetType | null
}

export default function ProductShowcase({
  products,
  pet: initialPet = null,
}: ProductShowcaseProps) {
  const [pet, setPet] = useState<PetType>(initialPet ?? "dogs")
  const [aisle, setAisle] = useState<string | null>(null)
  const [stages, setStages] = useState<Stage[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [bands, setBands] = useState<(typeof PRICE_BANDS)[number]["id"][]>([])
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortId>("popular")
  const [page, setPage] = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!initialPet) return
    setPet(initialPet)
    setAisle(null)
    setStages([])
    setBrands([])
    setBands([])
    setQuery("")
    setPage(1)
  }, [initialPet])

  const petLabel = pet === "dogs" ? "dog" : "cat"

  const forPet = useMemo(
    () => products.filter((p) => getPetTypes(p).includes(pet)),
    [products, pet],
  )
  const inAisle = useMemo(
    () => (aisle ? forPet.filter((p) => aislesOf(p).includes(aisle)) : forPet),
    [forPet, aisle],
  )

  const chips = useMemo(
    () =>
      [...countBy(forPet, aislesOf)]
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_CHIPS),
    [forPet],
  )
  const stageCounts = useMemo(() => countBy(inAisle, stageOf), [inAisle])
  const brandCounts = useMemo(
    () =>
      [
        ...countBy(inAisle, (p) =>
          [getBrand(p)].filter((b): b is string => !!b),
        ),
      ]
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_BRANDS),
    [inAisle],
  )
  const bandCounts = useMemo(
    () =>
      countBy(inAisle, (p) =>
        PRICE_BANDS.filter(
          (b) => priceOf(p) >= b.min && priceOf(p) < b.max,
        ).map((b) => b.id),
      ),
    [inAisle],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = inAisle.filter(
      (p) =>
        (!stages.length || stageOf(p).some((s) => stages.includes(s))) &&
        (!brands.length || brands.includes(getBrand(p) ?? "")) &&
        (!bands.length ||
          PRICE_BANDS.some(
            (b) =>
              bands.includes(b.id) && priceOf(p) >= b.min && priceOf(p) < b.max,
          )) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          (getBrand(p) ?? "").toLowerCase().includes(q)),
    )
    if (sort === "price-asc")
      return [...list].sort((a, b) => priceOf(a) - priceOf(b))
    if (sort === "price-desc")
      return [...list].sort((a, b) => priceOf(b) - priceOf(a))
    if (sort === "name-asc")
      return [...list].sort((a, b) => compareTitles(a.title, b.title))
    if (sort === "name-desc")
      return [...list].sort((a, b) => compareTitles(b.title, a.title))
    return list
  }, [inAisle, stages, brands, bands, query, sort])

  // Shown before the catalogue arrives would be an empty shell; the section appears once it lands.
  if (forPet.length === 0) return null

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const prices = forPet.map(priceOf).filter((n) => n > 0)
  const from = prices.length ? Math.min(...prices) : null

  /** Any change to what is shown starts again from page 1. */
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v)
      setPage(1)
    }
  const toggleIn = <T,>(
    set: React.Dispatch<React.SetStateAction<T[]>>,
    value: T,
  ) => {
    set((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    )
    setPage(1)
  }
  const choosePet = (next: PetType) => {
    setPet(next)
    setAisle(null)
    setStages([])
    setBrands([])
    setBands([])
    setPage(1)
  }
  const goTo = (p: number) => {
    setPage(p)
    sectionRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })
  }

  const stageRows: { id: Stage; label: string }[] = [
    { id: "young", label: pet === "dogs" ? "Puppy" : "Kitten" },
    { id: "adult", label: "Adult" },
    { id: "senior", label: "Senior" },
  ]

  const clear = () => { setAisle(null); setStages([]); setBrands([]); setBands([]); setQuery(""); setPage(1) }
  const filterCount = stages.length + brands.length + bands.length + (query.trim() ? 1 : 0)
  return <section id="shop" ref={sectionRef} className="chapter store" aria-labelledby="shop-heading">
    <div className="store-head"><div><h2 id="shop-heading" className="h-lg">Shop for {pet}</h2><p className="lede">{forPet.length} products{from !== null && <>, from {formatCurrency(from)}</>}. Pick an aisle, narrow it down, and add to your bag right here.</p></div><PetTypeSwitch selected={pet} onSelect={choosePet} /></div>
    <div className="store-tabs" role="group" aria-label="Aisles">{[["All", forPet.length] as const, ...chips].map(([name, count]) => <button type="button" className="chip" key={name} aria-pressed={name === "All" ? aisle === null : aisle === name} onClick={() => reset(setAisle)(name === "All" ? null : name)}>{name}<span className="n">{count}</span></button>)}</div>
    <div className="store-body">
      <aside id="home-store-filters" className={`filters sq${filtersOpen ? " open" : ""}`} aria-label="Product filters"><div className="f-head"><b>Filters</b><button type="button" className="link" onClick={clear}>Clear</button></div>
        {stageCounts.size > 0 && <fieldset><legend>Life stage</legend><div className="chips">{stageRows.map(({ id, label }) => <button type="button" key={id} className="chip" aria-pressed={stages.includes(id)} disabled={!stageCounts.get(id) && !stages.includes(id)} onClick={() => toggleIn(setStages, id)}>{label}<span className="n">{stageCounts.get(id) ?? 0}</span></button>)}</div></fieldset>}
        {brandCounts.length > 0 && <fieldset><legend>Brand</legend><ul className="checks">{brandCounts.map(([name,count]) => <li key={name}><FilterOption label={name} count={count} checked={brands.includes(name)} onToggle={() => toggleIn(setBrands,name)} /></li>)}</ul></fieldset>}
        <fieldset><legend>Price</legend><ul className="checks">{PRICE_BANDS.map(b => <li key={b.id}><FilterOption label={b.label} count={bandCounts.get(b.id) ?? 0} checked={bands.includes(b.id)} onToggle={() => toggleIn(setBands,b.id)} /></li>)}</ul></fieldset>
        <button type="button" className="btn navy filters-done" onClick={() => setFiltersOpen(false)}>Show {results.length} products</button>
      </aside>
      <div className="store-main"><div className="store-bar"><div className="crumbs"><button type="button" onClick={() => reset(setAisle)(null)}>{pet === "dogs" ? "Dogs" : "Cats"}</button>{aisle && <span aria-current="page">/ {aisle}</span>}</div><div className="store-tools"><label className="store-find"><Search className="ico" aria-hidden="true" /><span className="sr-only">Search these products</span><input type="search" value={query} onChange={e => reset(setQuery)(e.target.value)} placeholder={`Search ${petLabel} products`} /></label><button type="button" className="chip filter-btn" aria-controls="home-store-filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal className="ico" />Filters{filterCount > 0 && <span className="n on">{filterCount}</span>}</button><label className="chip sort">Sort by<select value={sort} onChange={e => reset(setSort)(e.target.value as SortId)}>{SORTS.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label></div></div>
      <div className="store-meta"><p aria-live="polite">{results.length ? <>Showing <b>{(current - 1) * PAGE_SIZE + 1} to {(current - 1) * PAGE_SIZE + shown.length}</b> of <b>{results.length}</b> products</> : "No products match"}</p>{filterCount > 0 && <button type="button" className="link" onClick={clear}>Clear filters</button>}</div>
      {shown.length > 0 ? <ProductGrid products={shown} onQuickView={setQuickViewProduct} columns={4} variant="reference" pet={pet} /> : <div className="empty sq"><p>Nothing matches those filters.</p><button type="button" className="btn navy sm" onClick={clear}>Clear all filters</button></div>}
      {pages > 1 && <nav className="pager" aria-label="Pages"><PageButton label="Previous page" disabled={current===1} onClick={() => goTo(current-1)}><ChevronLeft className="ico" /></PageButton>{pageList(current,pages).map((n,i) => n === "gap" ? <span key={`gap-${i}`}>&hellip;</span> : <PageButton key={n} label={`Page ${n}`} current={n===current} onClick={() => goTo(n)}>{n}</PageButton>)}<PageButton label="Next page" disabled={current===pages} onClick={() => goTo(current+1)}><ChevronRight className="ico" /></PageButton></nav>}
      </div>
    </div>
    {quickViewProduct && <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />}
  </section>
}

function FilterOption({ label, count, checked, onToggle }: { label: string; count: number; checked: boolean; onToggle: () => void }) {
  const empty = count === 0 && !checked
  return <label className={`check${empty ? " off" : ""}`}><input type="checkbox" checked={checked} disabled={empty} onChange={onToggle} /><span className="box" aria-hidden="true">&#10003;</span><span className="nm">{label}</span><em>{count}</em></label>
}
function PageButton({ label, current, disabled, onClick, children }: { label: string; current?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="pg" aria-label={label} aria-current={current ? "page" : undefined} disabled={disabled} onClick={onClick}>{children}</button>
}
