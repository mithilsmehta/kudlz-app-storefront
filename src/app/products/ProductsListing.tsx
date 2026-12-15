"use client"

/**
 * The /products page as the shopper uses it. Everything it shows arrives in
 * `listing`, worked out on the server (page.tsx, lib/productListing.ts); a
 * change of filter, sort, search, view or page is a navigation to the new URL,
 * which the server answers with the next listing.
 *
 * While that navigation is in flight the chosen state is shown straight away
 * (`pending`) and the grid dims, so a tick registers at once even though the
 * products behind it take a round trip.
 */

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { ChevronLeft, ChevronRight, Search, X, SlidersHorizontal } from "@/components/icons"
import type { Product } from "@/lib/api"
import { formatINR } from "@/lib/formatINR"
import { usePageCopy } from "@/lib/useSiteContent"
import { trackEvent } from "@/lib/recommendations"
import { buildListingQueryString, type Listing, type ListingQuery } from "@/lib/productListing"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import FilterSidebar from "@/components/products/FilterSidebar"
import FilterDrawer from "@/components/products/FilterDrawer"
import FilterChips from "@/components/products/FilterChips"
import SortDropdown from "@/components/products/SortDropdown"
import ProductGrid from "@/components/products/ProductGrid"
import PetTypeSwitch from "@/components/products/PetTypeSwitch"
import ProductListItem from "@/components/products/ProductListItem"
import QuickViewModal from "@/components/products/QuickViewModal"
import EmptyState from "@/components/products/EmptyState"
import { activeFilterCount, EMPTY_FILTERS, type Filters } from "@/components/products/filterTypes"

/** Page buttons to show: first, last and the current page with its neighbors, gaps as "…". */
function pageList(current: number, total: number): (number | "…")[] {
  const keep = new Set([1, total, current - 1, current, current + 1])
  const out: (number | "…")[] = []
  for (let n = 1; n <= total; n++) {
    if (!keep.has(n)) continue
    const last = out[out.length - 1]
    if (typeof last === "number" && n - last > 1) out.push("…")
    out.push(n)
  }
  return out
}

const SEARCH_DEBOUNCE_MS = 350

export default function ProductsListing({ listing }: { listing: Listing }) {
  // the page's words from Strapi (Page Text "Shop pages"); the built-in text where a line is empty
  const t = usePageCopy("shop")
  // The server builds the breadcrumb and heading in English; swap in Strapi's words here.
  const copy = (text: string) =>
    text === "Products" ? t("shop.list.products", "Products")
    : text === "Pet Fashion" ? t("shop.list.pet-fashion", "Pet Fashion")
    : text === "Shop By Breed" ? t("shop.list.shop-by-breed", "Shop By Breed")
    : text === "All products" ? t("shop.list.all-products", "All products")
    : text.startsWith("Shop for ") ? t("shop.list.shop-for", "Shop for {pets}").replace("{pets}", text.slice("Shop for ".length))
    : text
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  /* The state just asked for, shown until the server's listing for it arrives. */
  const [pending, setPending] = useState<ListingQuery | null>(null)
  const query = pending ?? { ...listing.query, page: listing.page }
  const { filters, sort, view } = query
  useEffect(() => setPending(null), [listing])

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const listingTop = useRef<HTMLDivElement>(null)

  const navigate = (next: ListingQuery) => {
    setPending(next)
    const qs = buildListingQueryString(next)
    startTransition(() => router.replace(qs ? `/products?${qs}` : "/products", { scroll: false }))
  }

  /* A new selection starts again from page 1; only paging keeps the page. */
  const setFilters = (next: Filters) => navigate({ ...query, filters: next, page: 1 })

  const goToPage = (n: number) => {
    navigate({ ...query, page: n })
    listingTop.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  /*
   * THE SEARCH BOX types into local state and asks the server once the shopper
   * pauses, rather than navigating per keystroke. It follows the URL when that
   * changes from elsewhere (Clear filters, a link back to /products).
   */
  const [searchInput, setSearchInput] = useState(listing.query.search)
  const typed = useRef(false)
  useEffect(() => {
    if (!typed.current) setSearchInput(listing.query.search)
  }, [listing.query.search])
  useEffect(() => {
    if (!typed.current) return
    const timeout = setTimeout(() => {
      typed.current = false
      const term = searchInput.trim()
      if (term !== query.search.trim()) navigate({ ...query, search: term, page: 1 })
      // Tracked once the visitor pauses typing, not per keystroke.
      if (term) trackEvent("search_performed", { metadata: { query: term } })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])
  const typeSearch = (value: string) => {
    typed.current = true
    setSearchInput(value)
  }

  const { products, total, firstIndex, pageCount, counts, aisles, petNoun } = listing
  const currentPage = query.page
  const allAisles = filters.categoryHandles.length === 0 && filters.subcategory.length === 0

  const PILL =
    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#aaaac8] focus-visible:ring-offset-2"
  const pillTone = (on: boolean) =>
    on ? "bg-kudlz-primary text-white" : "bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] hover:bg-[#f2f3f8]"
  const countTone = (on: boolean) =>
    `rounded-full px-1.5 text-[12px] font-bold tabular-nums ${on ? "bg-white/20" : "bg-[#f2f3f8]"}`

  return (
    <div className="catalog-page pb-16 md:pb-24">
      <div className="catalog-header kudlz-container pt-5">
        <Breadcrumbs items={listing.breadcrumbs.map((crumb) => ({ ...crumb, label: copy(crumb.label) }))} />

        <div className="mt-5 flex flex-col gap-4 md:mt-7 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="kudlz-heading text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-kudlz-primary sm:text-[44px]">
              {copy(listing.heading)}
            </h1>
            <p className="mt-2 text-[15px] text-[#535490] md:text-[16px]">
              {`${total} ${total === 1 ? t("shop.list.product", "product") : t("shop.list.products-lower", "products")}${
                listing.fromPrice !== null ? `, ${t("shop.list.from", "from")} ${formatINR(listing.fromPrice)}` : ""
              }. ${t("shop.list.intro", "Pick an aisle, narrow it down, and add to your bag right here.")}`}
            </p>
          </div>

          {/* Pet switch. Writes the same filters.petType the URL carries; a new
              pet drops the aisle, since aisles belong to one pet. */}
          <PetTypeSwitch
            selected={filters.petType.length === 1 ? filters.petType[0] : null}
            onSelect={(pet) => setFilters({
              ...filters,
              petType: filters.petType.length === 1 && filters.petType[0] === pet ? [] : [pet],
              categoryHandles: [],
              subcategory: [],
            })}
            className="self-start md:self-auto"
          />
        </div>

        {aisles.length > 0 && (
          <nav aria-label="Aisles" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              type="button"
              aria-pressed={allAisles}
              onClick={() => setFilters({ ...filters, categoryHandles: [], subcategory: [] })}
              className={`${PILL} ${pillTone(allAisles)}`}
            >
              {t("shop.list.all", "All")}
              <span className={countTone(allAisles)}>{listing.allAislesCount}</span>
            </button>
            {aisles.map((aisle) => {
              const on = filters.categoryHandles.length === 1 && filters.categoryHandles[0] === aisle.handle
              return (
                <button
                  key={aisle.handle}
                  type="button"
                  aria-pressed={on}
                  // Drops the mega-menu slug too: picking an aisle means that aisle (see FilterPanel history).
                  onClick={() => setFilters({ ...filters, categoryHandles: [aisle.handle], subcategory: [] })}
                  className={`${PILL} ${pillTone(on)}`}
                >
                  {aisle.name}
                  <span className={countTone(on)}>{aisle.count}</span>
                </button>
              )
            })}
          </nav>
        )}
      </div>

      <div ref={listingTop} className="kudlz-container scroll-mt-28 pt-6 md:pt-8">
        <FilterChips
          filters={filters}
          categoryLabels={listing.categoryLabels}
          onChange={setFilters}
        />

        <div className="flex items-start gap-6">
          <FilterSidebar
            counts={counts}
            filters={filters}
            onChange={setFilters}
          />

          <div className="min-w-0 flex-1">
            <div className="catalog-toolbar mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] xl:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {t("shop.list.filters", "Filters")}
                {activeFilterCount(filters) > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-kudlz-primary px-1 text-[12px] font-bold text-white">
                    {activeFilterCount(filters)}
                  </span>
                )}
              </button>

              <p className="hidden text-[14px] font-semibold text-kudlz-primary xl:block">
                {copy(listing.toolbarLabel)}
              </p>

              <div className="flex w-full items-center gap-2 md:ml-auto md:w-auto">
                {/*
                  THIS IS A FILTER, NOT THE SITE SEARCH. It narrows the listing in
                  place. Shown at every width: the layout's MobileSearchBar is the
                  site search and does not show this page's `?q=` (e.g. the Senior
                  menu link's q=senior), so hiding this below `md` left an active
                  filter with no visible field.
                */}
                <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-4 shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] focus-within:ring-2 focus-within:ring-[#aaaac8] md:w-[220px] md:flex-none lg:w-[260px]">
                  <Search className="h-4 w-4 shrink-0 text-[#a0a1c1]" aria-hidden="true" />
                  <span className="sr-only">{t("shop.list.filter-by-name", "Filter these products by name")}</span>
                  <input
                    value={searchInput}
                    onChange={(e) => typeSearch(e.target.value)}
                    placeholder={petNoun ? t("shop.list.search-pet", "Search {pet} products").replace("{pet}", petNoun.replace(/s$/, "")) : t("shop.list.search", "Search these products")}
                    className="w-full bg-transparent text-[14px] text-[#101264] outline-none placeholder:text-[#a0a1c1]"
                  />
                  {searchInput.length > 0 && (
                    <button
                      type="button"
                      onClick={() => typeSearch("")}
                      aria-label={t("shop.list.clear-search", "Clear search")}
                      className="shrink-0 text-[#a0a1c1] transition-colors hover:text-kudlz-primary"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </label>
                <SortDropdown value={sort} onChange={(next) => navigate({ ...query, sort: next, page: 1 })} />
              </div>
            </div>

            {total > 0 && (
              <p className="mb-3 text-[13px] text-[#535490]">
                {t("shop.list.showing", "Showing")} <b className="text-kudlz-primary">{firstIndex + 1} {t("shop.list.to", "to")} {firstIndex + products.length}</b> {t("shop.list.of", "of")}{" "}
                <b className="text-kudlz-primary">{total}</b> {t("shop.list.products-lower", "products")}
              </p>
            )}

            <div aria-busy={isPending} className={`transition-opacity duration-200 ${isPending ? "opacity-60" : ""}`}>
              {total === 0 ? (
                <EmptyState
                  searchTerm={listing.query.search}
                  onClearFilters={() => navigate({ ...query, filters: EMPTY_FILTERS, medusaCategory: null, page: 1 })}
                />
              ) : view === "grid" ? (
                <ProductGrid
                  variant="reference"
                  products={products}
                  onQuickView={setQuickViewProduct}
                  pet={filters.petType.length === 1 ? filters.petType[0] : null}
                />
              ) : (
                <ul>
                  {products.map((product) => (
                    <ProductListItem key={product.id} product={product} />
                  ))}
                </ul>
              )}
            </div>

            {pageCount > 1 && (
              <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  aria-label={t("shop.list.previous-page", "Previous page")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                {pageList(currentPage, pageCount).map((n, i) =>
                  n === "…" ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-[14px] text-[#8283ae]">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goToPage(n)}
                      aria-current={n === currentPage ? "page" : undefined}
                      aria-label={t("shop.list.page-n", "Page {n}").replace("{n}", String(n))}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-[14px] font-bold tabular-nums transition-colors ${
                        n === currentPage ? "bg-kudlz-primary text-white" : "bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] hover:bg-[#f2f3f8]"
                      }`}
                    >
                      {n}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === pageCount}
                  aria-label={t("shop.list.next-page", "Next page")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </div>

        <FilterDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          counts={counts}
          filters={filters}
          onChange={setFilters}
          resultCount={total}
        />

        {quickViewProduct && (
          <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
        )}
      </div>
    </div>
  )
}
