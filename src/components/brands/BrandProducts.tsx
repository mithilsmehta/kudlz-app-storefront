"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import { Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { brands } from "@/lib/brands"
import { brandMatcher } from "@/lib/brandStats"
import { getCheapestPrice, getPetTypes, type PetType } from "@/lib/productFacets"
import ProductCard from "@/components/ProductCard"
import { ChevronDown } from "@/components/icons"

const PAGE_SIZE = 10

type SortKey = "featured" | "price-asc" | "price-desc" | "newest"

const SORTS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest first" },
]

const COMPARATORS: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: () => 0,
  "price-asc": (a, b) => (getCheapestPrice(a) ?? 0) - (getCheapestPrice(b) ?? 0),
  "price-desc": (a, b) => (getCheapestPrice(b) ?? 0) - (getCheapestPrice(a) ?? 0),
  newest: (a, b) =>
    new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
}

const PET_LABELS: Record<PetType, string> = { dogs: "Dogs", cats: "Cats" }

/*
 * The same label the product card prints above each title, so a chip reads
 * exactly like the tag on the cards it filters to.
 */
const categoryLabel = (product: Product) => product.categories?.[0]?.name ?? null

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`
        inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5
        text-[13px] font-semibold transition-colors
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-1
        ${
          active
            ? "border-kudlz-primary bg-kudlz-primary text-white"
            : "border-[#dcdce8] bg-white text-[#5e5f97] hover:border-kudlz-primary hover:text-kudlz-primary"
        }
      `}
    >
      {children}
    </button>
  )
}

/**
 * `products` is the brand's listing as the server already matched it
 * (lib/liveBrands.ts). It is null only when the server could not load the
 * catalogue; the listing is then fetched here instead. The page keys this
 * component by brand slug, so filters and paging start over on each brand.
 */
export default function BrandProducts({
  brandSlug,
  brandName,
  products: serverProducts,
}: {
  brandSlug: string
  brandName: string
  products: Product[] | null
}) {
  const [fetched, setFetched] = useState<Product[] | null>(null)
  const products = serverProducts ?? fetched ?? []
  const loaded = serverProducts !== null || fetched !== null
  const [pet, setPet] = useState<PetType | "all">("all")
  const [category, setCategory] = useState<string>("all")
  const [sort, setSort] = useState<SortKey>("featured")
  const [visible, setVisible] = useState(PAGE_SIZE)

  useEffect(() => {
    if (serverProducts !== null) return
    let cancelled = false

    loadCatalogue()
      .then((all) => {
        // By slug: the CMS may rename a brand, never re-slug it.
        const match = brandMatcher(brands)
        if (!cancelled) setFetched(all.filter((p) => match(p)?.slug === brandSlug))
      })
      .catch(() => {
        if (!cancelled) setFetched([])
      })

    return () => {
      cancelled = true
    }
  }, [brandSlug, serverProducts])

  // Pet chips only appear when the brand's range actually spans both.
  const petOptions = useMemo(() => {
    const counts = new Map<PetType, number>()
    for (const p of products) for (const t of getPetTypes(p)) counts.set(t, (counts.get(t) ?? 0) + 1)
    return counts.size > 1 ? (["dogs", "cats"] as PetType[]).filter((t) => counts.has(t)) : []
  }, [products])

  const byPet = useMemo(
    () => (pet === "all" ? products : products.filter((p) => getPetTypes(p).includes(pet))),
    [products, pet],
  )

  // Category counts follow the pet filter, so every chip shown leads somewhere.
  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of byPet) {
      const label = categoryLabel(p)
      if (label) counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [byPet])

  const results = useMemo(() => {
    const filtered =
      category === "all" ? byPet : byPet.filter((p) => categoryLabel(p) === category)
    return [...filtered].sort(COMPARATORS[sort])
  }, [byPet, category, sort])

  // Any filter or sort change starts the list over from the top page.
  useEffect(() => setVisible(PAGE_SIZE), [pet, category, sort])

  // A pet switch can leave the chosen category with nothing in it.
  useEffect(() => {
    if (category !== "all" && !categoryOptions.some(([label]) => label === category)) {
      setCategory("all")
    }
  }, [categoryOptions, category])

  const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5"

  return (
    <div>
      {/* ============ HEADER + CONTROLS ============ */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="kudlz-heading text-[22px] leading-tight sm:text-[26px]">
            Shop {brandName}
          </h2>
          <p className="mt-1 text-[13px] text-[#7e7fab]" aria-live="polite">
            {loaded
              ? `${results.length} ${results.length === 1 ? "product" : "products"}`
              : "Loading products…"}
          </p>
        </div>

        {products.length > 1 && (
          <label className="relative flex h-10 items-center rounded-full border border-[#dcdce8] bg-white pl-4 pr-9 text-[13px] font-semibold text-kudlz-primary hover:border-kudlz-primary">
            <span className="mr-1.5 font-medium text-[#7e7fab]">Sort:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="cursor-pointer appearance-none bg-transparent font-semibold focus:outline-none"
            >
              {SORTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3.5 h-4 w-4 text-[#7e7fab]"
              aria-hidden="true"
            />
          </label>
        )}
      </div>

      {(petOptions.length > 0 || categoryOptions.length > 1) && (
        <div
          className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          role="group"
          aria-label={`Filter ${brandName} products`}
        >
          {petOptions.length > 0 && (
            <>
              <Chip active={pet === "all"} onClick={() => setPet("all")}>
                All pets
              </Chip>
              {petOptions.map((t) => (
                <Chip key={t} active={pet === t} onClick={() => setPet(t)}>
                  {PET_LABELS[t]}
                </Chip>
              ))}
              {categoryOptions.length > 1 && (
                <span aria-hidden="true" className="mx-1 w-px shrink-0 self-stretch bg-[#dcdce8]" />
              )}
            </>
          )}

          {categoryOptions.length > 1 && (
            <>
              <Chip active={category === "all"} onClick={() => setCategory("all")}>
                All categories
              </Chip>
              {categoryOptions.map(([label, count]) => (
                <Chip key={label} active={category === label} onClick={() => setCategory(label)}>
                  {label}
                  <span className={category === label ? "text-white/70" : "text-[#a5a6c5]"}>
                    {count}
                  </span>
                </Chip>
              ))}
            </>
          )}
        </div>
      )}

      {/* ============ GRID ============ */}
      {!loaded ? (
        <div className={grid}>
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <div
              key={i}
              className="aspect-[1/1.5] animate-pulse rounded-[16px] border border-[#e5e6ee] bg-[#f2f3f8]"
            />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#d8d9e6] bg-[#f2f3f8] px-6 py-10 text-center">
          <p className="kudlz-heading text-[18px]">No {brandName} products in stock right now</p>
          <p className="mx-auto mt-1.5 max-w-[46ch] text-[13.5px] text-[#7e7fab]">
            We&rsquo;re restocking soon. In the meantime, browse the full catalogue for similar picks.
          </p>
          <Link href="/products" className="kudlz-button-primary mt-5">
            Browse all products
          </Link>
        </div>
      ) : (
        <>
          <div className={grid}>
            {results.slice(0, visible).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {results.length > visible && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p className="text-[12.5px] text-[#7e7fab]">
                Showing {visible} of {results.length}
              </p>
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="kudlz-button-secondary min-w-[180px]"
              >
                Show more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
