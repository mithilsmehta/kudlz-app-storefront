"use client"

import { MERCH_TAG_GROUP, TAG_GROUPS, type TagGroup } from "@/lib/productTags"

/**
 * All Products — filterable/sortable listing over the live Medusa catalog.
 * Filter facets (pet type, category, breed, brand, stock) read the
 * metadata the backend's seed-kudlz-catalog.ts stamps on each product (see
 * src/lib/productFacets.ts). Every product in the catalog is a Dogs or Cats
 * product, so the whole catalog is shown and filtered rather than
 * pre-filtered on load. Filter/sort/view state is mirrored into the URL so
 * results are shareable and survive back/reload, the same way the old page
 * honoured `category` and `q`.
 */

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Search, X, SlidersHorizontal } from "@/components/icons"
import {
  CategoryRow,
  Product,
  getCategories,
  getCategoryTree,
} from "@/lib/api"
import {
  getCheapestPrice,
  PetType,
  ProductCategory,
} from "@/lib/productFacets"
import { buildCategoryTree, EMPTY_CATEGORY_TREE, rootsForPets } from "@/lib/categoryTree"
import { formatINR } from "@/lib/formatINR"
import { trackEvent } from "@/lib/recommendations"
import { catsMenu, dogsMenu, findItemWithCategory } from "@/lib/taxonomy"
import { BREEDS } from "@/lib/homeContent"
import Spinner from "@/components/Spinner"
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
import {
  activeFilterCount,
  EMPTY_FILTERS,
  FacetDimension,
  FacetProducts,
  Filters,
  matchesFilters,
  CATEGORY_OPTIONS,
  PET_TYPE_OPTIONS,
  PRICE_RANGES,
  PriceRangeId,
  SORT_OPTIONS,
  SortKey,
  toggleValue,
  ViewMode,
} from "@/components/products/filterTypes"
import { loadCatalogue, peekCatalogue } from "@/lib/useCatalogue"

const PAGE_SIZE = 12

const SORT_COMPARATORS: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: () => 0,
  "price-asc": (a, b) => (getCheapestPrice(a) ?? Infinity) - (getCheapestPrice(b) ?? Infinity) || 0,
  "price-desc": (a, b) => (getCheapestPrice(b) ?? 0) - (getCheapestPrice(a) ?? 0),
  newest: (a, b) =>
    new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
}

const isSortKey = (value: string | null): value is SortKey =>
  !!value && SORT_OPTIONS.some((o) => o.value === value)

const pageFromParams = (params: URLSearchParams): number =>
  Math.min(50, Math.max(1, Math.floor(Number(params.get("page"))) || 1))

const parseFiltersFromParams = (params: URLSearchParams): Filters => ({
  tags: (params.get("tags")?.split(",") ?? []).filter((tag) => [...Object.keys(TAG_GROUPS), MERCH_TAG_GROUP].some((group) => tag.startsWith(`${group}:`) && tag.length > group.length + 1)),
  petType: (params.get("pet")?.split(",") ?? []).filter((v): v is PetType => PET_TYPE_OPTIONS.some((o) => o.value === v)),
  category: (params.get("cat")?.split(",") ?? []).filter((v): v is ProductCategory => CATEGORY_OPTIONS.some((o) => o.value === v)),
  subcategory: params.get("sub")?.split(",").filter(Boolean) ?? [],
  categoryHandles: params.get("c")?.split(",").filter(Boolean) ?? [],
  breed: params.get("breed")?.split(",").filter(Boolean) ?? [],
  brand: params.get("brand")?.split(",").filter(Boolean) ?? [],
  priceRange: PRICE_RANGES.find((r) => r.id === params.get("price"))?.id ?? null,
  inStockOnly: params.get("stock") === "1",
})

const buildQueryString = (
  filters: Filters,
  sort: SortKey,
  view: ViewMode,
  search: string,
  medusaCategory: string | null,
  page = 1
): string => {
  const params = new URLSearchParams()
  if (filters.tags.length) params.set("tags", filters.tags.join(","))
  // Kept in the URL rather than consumed on mount, so a category listing
  // survives reload, back and being shared. See MEDUSA CATEGORY below.
  if (medusaCategory) params.set("category", medusaCategory)
  if (filters.petType.length) params.set("pet", filters.petType.join(","))
  if (filters.category.length) params.set("cat", filters.category.join(","))
  if (filters.subcategory.length) params.set("sub", filters.subcategory.join(","))
  if (filters.categoryHandles.length) params.set("c", filters.categoryHandles.join(","))
  if (filters.breed.length) params.set("breed", filters.breed.join(","))
  if (filters.brand.length) params.set("brand", filters.brand.join(","))
  if (filters.priceRange) params.set("price", filters.priceRange)
  if (filters.inStockOnly) params.set("stock", "1")
  if (sort !== "featured") params.set("sort", sort)
  if (view !== "grid") params.set("view", view)
  if (search.trim()) params.set("q", search.trim())
  if (page > 1) params.set("page", String(page))
  return params.toString()
}

// ============================================================
// MEDUSA CATEGORY  (`?category=<id-or-name>`)
// ============================================================
//
// Two different things arrive on this param, and they need opposite handling.
//
//   - A PET DEPARTMENT ("Dogs", "Cats") from the Footer or ShopByPet. No
//     product is filed directly under these — they are the mega menu's
//     taxonomy, not the tree the catalogue sits in — so filtering the
//     catalogue by such an id would empty the page. These are translated into
//     the pet-type facet instead, by the map below, and the param is dropped.
//
//   - A REAL CATALOGUE CATEGORY ("Dog Dry Food", "Pet Fashion", ...) from the
//     homepage category rail. Products do carry these, so the id is applied
//     directly as a filter and kept in the URL.
//
// Anything else — an id from a database that no longer exists, a hand-edited
// URL — matches no product and no map entry, so it is ignored rather than
// emptying the listing.
//
// Top-level pet categories a `?category=` link should resolve to a pet type.
// Child categories (Dog Food, etc.) aren't part of this map, so they fall
// through to the catalogue-category path.
const LEGACY_CATEGORY_TO_PET_TYPES: Record<string, PetType[]> = {
  Dogs: ["dogs"],
  Cats: ["cats"],
}

/** Page buttons to show: first, last and the current page with its neighbours, gaps as "…". */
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

function ProductsView() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [products, setProducts] = useState<Product[]>(() => peekCatalogue() ?? [])
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([])
  const [categoryRows, setCategoryRows] = useState<CategoryRow[]>([])
  const [isLoading, setIsLoading] = useState(() => !peekCatalogue())

  const [filters, setFilters] = useState<Filters>(() => parseFiltersFromParams(searchParams))
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "")

  /* See MEDUSA CATEGORY above. Null once translated to a pet type, or when the
   * id matches nothing in the catalogue. */
  const [medusaCategory, setMedusaCategory] = useState<string | null>(
    () => searchParams.get("category")
  )
  const [sort, setSort] = useState<SortKey>(() => {
    const param = searchParams.get("sort")
    return isSortKey(param) ? param : "featured"
  })
  const [view, setView] = useState<ViewMode>(() =>
    searchParams.get("view") === "list" ? "list" : "grid"
  )

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [page, setPage] = useState(() => pageFromParams(searchParams))
  const listingTop = useRef<HTMLDivElement>(null)

  const legacyCategoryHandled = useRef(false)

  /*
   * The query string this component last WROTE itself (see the URL-sync
   * effect below). Distinguishes "the URL changed because we just called
   * router.replace" from "the URL changed because a Link somewhere else on
   * /products navigated here" — a mega-menu subcategory link, a breadcrumb,
   * a category-page browse link, anything that lands back on this same
   * route with new params while this component stays mounted.
   *
   * Without this, clicking a second such link while already on /products
   * did nothing visible: the address bar updated, but `filters` etc. were
   * seeded from `searchParams` only once, in each useState's lazy
   * initializer, on the ORIGINAL mount — a later external navigation was
   * never read back in.
   */
  const lastAppliedQuery = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const [prods, cats, tree] = await Promise.all([
          loadCatalogue(),
          getCategories(),
          getCategoryTree(),
        ])
        if (cancelled) return
        setProducts(prods)
        setCategories(cats)
        setCategoryRows(tree)
      } catch (e) {
        console.log("Error loading products:", e)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  // Resolve `?category=` once the catalogue is in. See MEDUSA CATEGORY above:
  // a pet department becomes a pet-type filter, a real catalogue category stays
  // as a category filter, anything else is dropped.
  useEffect(() => {
    if (legacyCategoryHandled.current) return
    if (categories.length === 0 && products.length === 0) return

    const categoryParam = searchParams.get("category")
    if (!categoryParam) {
      legacyCategoryHandled.current = true
      return
    }

    const match = categories.find(
      (c) => c.id === categoryParam || c.name === categoryParam
    )
    const petTypes = match ? LEGACY_CATEGORY_TO_PET_TYPES[match.name] : undefined

    if (petTypes) {
      setFilters((f) => (f.petType.length === 0 ? { ...f, petType: petTypes } : f))
      // Dropped deliberately: no product is filed under the pet department, so
      // leaving it on as a category filter would empty the listing it was
      // meant to open.
      setMedusaCategory(null)
    } else if (
      !products.some((p) => (p.categories ?? []).some((c) => c.id === categoryParam))
    ) {
      // Matches nothing in the catalogue — ignore it rather than show zero
      // results for a category that isn't there.
      setMedusaCategory(null)
    }

    legacyCategoryHandled.current = true
  }, [categories, products, searchParams])

  // Mirror filter/sort/view/search state into the URL so results are
  // shareable and survive reload/back, without spamming browser history.
  useEffect(() => {
    const qs = buildQueryString(filters, sort, view, searchQuery, medusaCategory, page)
    lastAppliedQuery.current = qs
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false })
  }, [filters, sort, view, searchQuery, medusaCategory, page, router])

  // Re-read the URL whenever it changed for a reason OTHER than the effect
  // above — i.e. an external navigation landed on /products with new
  // params while this component was already mounted. See lastAppliedQuery.
  useEffect(() => {
    const incoming = searchParams.toString()
    if (incoming === (lastAppliedQuery.current ?? "")) return

    setFilters(parseFiltersFromParams(searchParams))
    setSearchQuery(searchParams.get("q") || "")
    setMedusaCategory(searchParams.get("category"))
    const sortParam = searchParams.get("sort")
    setSort(isSortKey(sortParam) ? sortParam : "featured")
    setView(searchParams.get("view") === "list" ? "list" : "grid")
    setPage(pageFromParams(searchParams))
    // Lets the legacy `?category=` effect above re-evaluate the new value.
    legacyCategoryHandled.current = false

    lastAppliedQuery.current = incoming
  }, [searchParams])

  // Debounced so a track fires once the visitor pauses typing, not per keystroke.
  useEffect(() => {
    const query = searchQuery.trim()
    if (!query) return
    const timeout = setTimeout(() => {
      trackEvent("search_performed", { metadata: { query } })
    }, 600)
    return () => clearTimeout(timeout)
  }, [searchQuery])

  /*
   * TWO TREES, DELIBERATELY.
   *
   * `categoryTree` is built over the whole catalogue and is the one the
   * filter PREDICATE resolves handles against, plus the one the chips read
   * their labels from. It has to stay complete: buildCategoryTree prunes
   * branches that count zero, and a pruned handle is a handle
   * matchesCategoryFilter can no longer resolve, which would quietly turn a
   * selection into "matches nothing" the moment another filter narrowed the
   * catalogue past it.
   *
   * `countsTree` below is the one the sidebar RENDERS, and it is counted
   * against only the products that survive the other filters.
   */
  const categoryTree = useMemo(
    () =>
      categoryRows.length === 0
        ? EMPTY_CATEGORY_TREE
        : buildCategoryTree(categoryRows, products),
    [categoryRows, products],
  )

  const filterContext = useMemo(
    () => ({ categoryTree, search: searchQuery, medusaCategory }),
    [categoryTree, searchQuery, medusaCategory],
  )

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => matchesFilters(p, filters, filterContext))
    return [...list].sort(SORT_COMPARATORS[sort])
  }, [products, filters, filterContext, sort])

  /*
   * What each sidebar group counts against.
   *
   * A group is counted over the products that pass every OTHER filter, so the
   * number beside a box is how many results ticking it would produce. Counting
   * the whole catalogue instead — which is what this page used to do — is how
   * a category could advertise "1" and then return "No products found": the
   * 1 was a product that existed somewhere in the catalogue, not one that
   * survived the filters already applied.
   *
   * A group is NOT counted against itself, because a group's own boxes are
   * OR-ed. Including it would make every unticked box in a group read zero as
   * soon as one box in it was ticked.
   */
  const facetProducts = useMemo<FacetProducts>(() => {
    const forDimension = (dimension: FacetDimension) =>
      products.filter((p) => matchesFilters(p, filters, filterContext, dimension))

    return {
      tags: Object.fromEntries((Object.keys(TAG_GROUPS) as TagGroup[]).map((group) => [group, forDimension(group)])) as Record<TagGroup, Product[]>,
      petType: forDimension("petType"),
      category: forDimension("category"),
      categoryGroup: forDimension("categoryGroup"),
      breed: forDimension("breed"),
      brand: forDimension("brand"),
      price: forDimension("price"),
    }
  }, [products, filters, filterContext])

  /* The tree as the sidebar shows it: counted against everything except the
   * category group itself, and with the branches that can no longer return a
   * product pruned away rather than left offering an empty listing. */
  const countsTree = useMemo(
    () =>
      categoryRows.length === 0
        ? EMPTY_CATEGORY_TREE
        : buildCategoryTree(categoryRows, facetProducts.categoryGroup),
    [categoryRows, facetProducts.categoryGroup],
  )

  // Reset pagination whenever the result set would change under it. Keyed on
  // the values rather than "not the first run", so mounting (twice, in dev)
  // keeps the page count restored from the URL (QA KQA-08).
  const resultKey = JSON.stringify([filters, searchQuery, sort, medusaCategory])
  const lastResultKey = useRef(resultKey)
  useEffect(() => {
    if (lastResultKey.current === resultKey) return
    lastResultKey.current = resultKey
    setPage(1)
  }, [resultKey])

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const firstIndex = (currentPage - 1) * PAGE_SIZE
  const visibleProducts = filteredProducts.slice(firstIndex, firstIndex + PAGE_SIZE)

  const goToPage = (n: number) => {
    setPage(n)
    listingTop.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  /* The active catalogue category's name, read off the products rather than
   * fetched: getCategories() doesn't return this tree. */
  const medusaCategoryLabel = medusaCategory
    ? products
        .flatMap((p) => p.categories ?? [])
        .find((c) => c.id === medusaCategory)?.name ?? null
    : null

  const activePetLabel =
    filters.petType.length === 1
      ? PET_TYPE_OPTIONS.find((o) => o.value === filters.petType[0])?.label
      : null

  /*
   * The "Pet Fashion" nav link (useNavLinks.ts) unions the Dogs Fashion and
   * Cats Fashion top-level categories via ?c=, rather than linking to a
   * dedicated route — see matchesCategoryFilter in categoryTree.ts. Detected
   * here only for the heading/breadcrumb label; the filtering itself needs no
   * special-casing.
   */
  const isPetFashionView =
    filters.categoryHandles.length === 2 &&
    ["kudlz-pet-fashion", "kudlz-cats-fashion"].every((h) => filters.categoryHandles.includes(h))

  // Deepest single-selection wins so the trail reads like the mega menu path
  // that would have produced it. Multi-select combinations don't
  // get a deep trail — there's no one path that represents "3 categories at
  // once" — so they fall back to the plain "Products" crumb.
  const breadcrumbItems = (() => {
    const base = [{ label: "Home", href: "/" }]

    if (filters.subcategory.length === 1 && activePetLabel) {
      const menu = filters.petType[0] === "dogs" ? dogsMenu : catsMenu
      const found = findItemWithCategory(menu, filters.subcategory[0])
      return [
        ...base,
        { label: activePetLabel, href: `/products?pet=${filters.petType[0]}` },
        ...(found ? [{ label: found.categoryLabel }, { label: found.itemLabel }] : []),
      ]
    }

    if (medusaCategoryLabel) {
      return [...base, { label: "Products", href: "/products" }, { label: medusaCategoryLabel }]
    }

    if (isPetFashionView) {
      return [...base, { label: "Products", href: "/products" }, { label: "Pet Fashion" }]
    }

    if (filters.breed.length === 1) {
      const breedLabel = BREEDS.find((b) => b.slug === filters.breed[0])?.name ?? filters.breed[0]
      return [...base, { label: "Shop By Breed", href: "/products?pet=dogs" }, { label: breedLabel }]
    }

    return [
      ...base,
      activePetLabel ? { label: "Products", href: "/products" } : { label: "Products" },
      ...(activePetLabel ? [{ label: activePetLabel }] : []),
    ]
  })()

  /* Aisle pills: one level under the departments for the selected pet, counted against every
   * filter except the category group (countsTree), like the sidebar counts. */
  const otherPet = filters.petType.length === 1 ? (filters.petType[0] === "dogs" ? /\bcats?\b/i : /\bdogs?\b/i) : null
  const aisles = rootsForPets(countsTree, filters.petType)
    .flatMap((root) => (root.children.length ? root.children : [root]))
    // A shared department ("Pet Fashion") has a child per species; keep the selected one's.
    .filter((aisle) => !otherPet?.test(aisle.name))
  const allAisles = filters.categoryHandles.length === 0 && filters.subcategory.length === 0
  const currentAisle =
    filters.categoryHandles.length === 1
      ? aisles.find((a) => a.handle === filters.categoryHandles[0])?.name
      : undefined

  const fromPrice = filteredProducts.reduce<number | null>((min, p) => {
    const price = getCheapestPrice(p)
    return price !== null && (min === null || price < min) ? price : min
  }, null)

  const petNoun = activePetLabel?.toLowerCase()
  const heading = isPetFashionView ? "Pet Fashion" : petNoun ? `Shop for ${petNoun}` : "All products"

  const PILL =
    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#aaaac8] focus-visible:ring-offset-2"
  const pillTone = (on: boolean) =>
    on ? "bg-kudlz-primary text-white" : "bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] hover:bg-[#f2f3f8]"
  const countTone = (on: boolean) =>
    `rounded-full px-1.5 text-[11px] font-bold tabular-nums ${on ? "bg-white/20" : "bg-[#f2f3f8]"}`

  return (
    <div className="bg-[#f6f6f9] pb-16 md:pb-24">
      <div className="kudlz-container pt-5">
        <Breadcrumbs items={breadcrumbItems} />

        <div className="mt-5 flex flex-col gap-4 md:mt-7 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="kudlz-heading text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-kudlz-primary sm:text-[44px]">
              {heading}
            </h1>
            <p className="mt-2 text-[14px] text-[#535490] md:text-[15px]">
              {isLoading
                ? "Loading products…"
                : `${filteredProducts.length} ${filteredProducts.length === 1 ? "product" : "products"}${
                    fromPrice !== null ? `, from ${formatINR(fromPrice)}` : ""
                  }. Pick an aisle, narrow it down, and add to your bag right here.`}
            </p>
          </div>

          {/* Pet switch. Writes the same filters.petType the URL carries; a new
              pet drops the aisle, since aisles belong to one pet. */}
          <PetTypeSwitch
            selected={filters.petType.length === 1 ? filters.petType[0] : null}
            onSelect={(pet) => setFilters((f) => ({
              ...f,
              petType: f.petType.length === 1 && f.petType[0] === pet ? [] : [pet],
              categoryHandles: [],
              subcategory: [],
            }))}
            className="self-start md:self-auto"
          />
        </div>

        {aisles.length > 0 && (
          <nav aria-label="Aisles" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              type="button"
              aria-pressed={allAisles}
              onClick={() => setFilters((f) => ({ ...f, categoryHandles: [], subcategory: [] }))}
              className={`${PILL} ${pillTone(allAisles)}`}
            >
              All
              <span className={countTone(allAisles)}>{facetProducts.categoryGroup.length}</span>
            </button>
            {aisles.map((aisle) => {
              const on = filters.categoryHandles.length === 1 && filters.categoryHandles[0] === aisle.handle
              return (
                <button
                  key={aisle.handle}
                  type="button"
                  aria-pressed={on}
                  // Drops the mega-menu slug too: picking an aisle means that aisle (see FilterPanel history).
                  onClick={() => setFilters((f) => ({ ...f, categoryHandles: [aisle.handle], subcategory: [] }))}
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
          categoryTree={categoryTree}
          onChange={setFilters}
        />

        <div className="flex items-start gap-6">
          <FilterSidebar
            facetProducts={facetProducts}
            filters={filters}
            onChange={setFilters}
          />

          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] xl:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Filters
                {activeFilterCount(filters) > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-kudlz-primary px-1 text-[11px] font-bold text-white">
                    {activeFilterCount(filters)}
                  </span>
                )}
              </button>

              <p className="hidden text-[13px] font-semibold text-kudlz-primary xl:block">
                {currentAisle ?? medusaCategoryLabel ?? activePetLabel ?? "All products"}
              </p>

              <div className="ml-auto flex items-center gap-2">
                {/*
                  THIS IS A FILTER, NOT THE SITE SEARCH. It narrows the listing in
                  place. Hidden below `md`, where the layout's MobileSearchBar is
                  already on screen and two identical fields would read as one
                  search doing two different things.
                */}
                <label className="hidden h-10 w-[220px] items-center gap-2 rounded-full bg-white px-4 shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] focus-within:ring-2 focus-within:ring-[#aaaac8] md:flex lg:w-[260px]">
                  <Search className="h-4 w-4 shrink-0 text-[#a0a1c1]" aria-hidden="true" />
                  <span className="sr-only">Filter these products by name</span>
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={petNoun ? `Search ${petNoun.replace(/s$/, "")} products` : "Search these products"}
                    className="w-full bg-transparent text-[13px] text-[#101264] outline-none placeholder:text-[#a0a1c1]"
                  />
                  {searchQuery.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="shrink-0 text-[#a0a1c1] transition-colors hover:text-kudlz-primary"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </label>
                <SortDropdown value={sort} onChange={setSort} />
              </div>
            </div>

            {!isLoading && filteredProducts.length > 0 && (
              <p className="mb-3 text-[12px] text-[#535490]">
                Showing <b className="text-kudlz-primary">{firstIndex + 1} to {firstIndex + visibleProducts.length}</b> of{" "}
                <b className="text-kudlz-primary">{filteredProducts.length}</b> products
              </p>
            )}

            {isLoading ? (
              <div className="flex min-h-screen flex-col items-center py-24">
                <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading collection" />
                <p className="mt-3 text-sm text-[#8283ae]">Loading collection...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                searchTerm={searchQuery}
                onClearFilters={() => {
                  setFilters(EMPTY_FILTERS)
                  setMedusaCategory(null)
                }}
              />
            ) : view === "grid" ? (
              <ProductGrid
                products={visibleProducts}
                onQuickView={setQuickViewProduct}
                pet={filters.petType.length === 1 ? filters.petType[0] : null}
              />
            ) : (
              <ul className="transition-opacity duration-200">
                {visibleProducts.map((product) => (
                  <ProductListItem key={product.id} product={product} />
                ))}
              </ul>
            )}

            {!isLoading && pageCount > 1 && (
              <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-kudlz-primary shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                {pageList(currentPage, pageCount).map((n, i) =>
                  n === "…" ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-[13px] text-[#8283ae]">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goToPage(n)}
                      aria-current={n === currentPage ? "page" : undefined}
                      aria-label={`Page ${n}`}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-[13px] font-bold tabular-nums transition-colors ${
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
                  aria-label="Next page"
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
          facetProducts={facetProducts}
          filters={filters}
          onChange={setFilters}
          resultCount={filteredProducts.length}
        />

        {quickViewProduct && (
          <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
        )}
      </div>
    </div>
  )
}

/**
 * useSearchParams needs a Suspense boundary so the rest of the route can be
 * prerendered rather than bailing out to fully-dynamic rendering.
 */
export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        // A full viewport tall, so the footer is not pulled up and then pushed back down (QA BUG-010).
        <div className="flex min-h-screen justify-center py-16">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      }
    >
      <ProductsView />
    </Suspense>
  )
}
