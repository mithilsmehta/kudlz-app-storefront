"use client"

/**
 * ============================================================
 * SEARCH RESULTS
 * ============================================================
 *
 * Reuses the listing page's own building blocks rather than restating them:
 * ProductGrid (and therefore ProductCard, with its wishlist and add-to-cart
 * behavior) and QuickViewModal. The only things this page owns are the query
 * and the refinement.
 *
 * ── THE CHIPS NOW COME FROM THE SEARCH ENGINE ──────────────────────────────
 *
 * They used to be computed in the browser: fetch up to 100 products, then test
 * each one against every candidate facet and keep the chips that happened to
 * split the results. That worked, but it could only ever describe the products
 * it had downloaded — a chip's count was the count within the first 100 hits,
 * not within the match set, and refining could not reach a product that had not
 * been fetched.
 *
 * Meilisearch computes facet counts over the WHOLE match set, so the chips now
 * carry real totals and refining re-queries the server. A chip says how many
 * products it will show, and it is right.
 *
 * ── WHY THE CHIP LIST IS FROZEN WHILE A CHIP IS ACTIVE ─────────────────────
 *
 * Facet counts come back scoped to the current filter, so once "Grain-Free" is
 * selected the response describes only grain-free products and every other chip
 * would vanish — leaving the shopper with no way back except the All chip.
 * `baseFacets` keeps the unfiltered distribution from the last unrefined search
 * and renders the rail from that, so the chips stay put and stay clickable.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

import { SearchX } from "@/components/icons"
import ProductGrid from "@/components/products/ProductGrid"
import SuggestProductButton from "@/components/product-suggestion/SuggestProductButton"
import QuickViewModal from "@/components/products/QuickViewModal"
import Spinner from "@/components/Spinner"

import { searchProducts, type Product, type SearchFilters } from "@/lib/api"
import {
  CATEGORY_OPTIONS,
  PET_TYPE_OPTIONS,
} from "@/components/products/filterTypes"
import { trackEvent } from "@/lib/recommendations"

/** A refinement the current result set actually supports. */
interface Chip {
  /** The facet this chip filters on, as /store/search names it. */
  facet: keyof SearchFilters
  /** The raw value sent to the server. */
  value: string
  /** What the shopper reads. */
  label: string
  /** How many products carry it, across the whole match set. */
  count: number
}

/** Facet slug -> human label, for the facets that have a fixed vocabulary. */
const CATEGORY_LABELS = new Map(
  CATEGORY_OPTIONS.map((option) => [option.value as string, option.label]),
)
const PET_TYPE_LABELS = new Map(
  PET_TYPE_OPTIONS.map((option) => [option.value as string, option.label]),
)

/** "grain-free-puppy" -> "Grain Free Puppy", for slugs with no fixed label. */
const titleCase = (slug: string) =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

/** Highest count first, so the most useful refinement is the nearest one. */
const byCountDesc = (a: Chip, b: Chip) => b.count - a.count

export default function SearchResults() {
  const t = usePageCopy("shop")
  const router = useRouter()
  const searchParams = useSearchParams()

  const query = searchParams.get("q") || ""

  const [products, setProducts] = useState<Product[]>([])
  const [count, setCount] = useState(0)
  const [facets, setFacets] = useState<Record<string, Record<string, number>>>(
    {},
  )
  // Loading from the first paint when there is a query, not "0 products found" (QA BUG-008).
  const [isLoading, setIsLoading] = useState(() => !!query.trim())
  const [error, setError] = useState<string | null>(null)

  /** The unfiltered facet distribution — see the note at the top of the file. */
  const [baseFacets, setBaseFacets] = useState<
    Record<string, Record<string, number>>
  >({})

  const [activeChip, setActiveChip] = useState<Chip | null>(null)
  const [quickView, setQuickView] = useState<Product | null>(null)

  const trimmed = query.trim()

  /* A new query invalidates the refinement chosen for the previous one. */
  useEffect(() => {
    setActiveChip(null)
    setBaseFacets({})
  }, [trimmed])

  /**
   * ============================================================
   * LOAD
   * ============================================================
   *
   * Aborted on query or refinement change for the same reason the dropdown
   * does it: a slow answer for the previous term must not land on top of the
   * current one.
   */
  useEffect(() => {
    if (!trimmed) {
      setProducts([])
      setCount(0)
      setFacets({})
      setError(null)
      setIsLoading(false)
      return
    }

    const controller = new AbortController()

    setIsLoading(true)
    setError(null)

    const filters: SearchFilters | undefined = activeChip
      ? { [activeChip.facet]: [activeChip.value] }
      : undefined

    /* A full page of results here, unlike the dropdown's short list. */
    searchProducts(trimmed, { limit: 100, signal: controller.signal, filters })
      .then((result) => {
        if (controller.signal.aborted) return

        setProducts(result.products)
        setCount(result.count)
        setFacets(result.facets)

        /*
         * Only an unrefined search describes the whole match set, so only an
         * unrefined search may replace the chip rail's source.
         */
        if (!activeChip) setBaseFacets(result.facets)

        setIsLoading(false)

        trackEvent("search_performed", { metadata: { query: trimmed } })
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        if (e instanceof DOMException && e.name === "AbortError") return

        setProducts([])
        setCount(0)
        setError("Something went wrong while searching. Please try again.")
        setIsLoading(false)
      })

    return () => controller.abort()
  }, [trimmed, activeChip])

  /**
   * ============================================================
   * REFINEMENT CHIPS
   * ============================================================
   */
  const chips = useMemo<Chip[]>(() => {
    const source = Object.keys(baseFacets).length > 0 ? baseFacets : facets

    const total = Object.values(source.category ?? {}).reduce(
      (sum, n) => sum + n,
      0,
    )

    const collect = (
      facet: keyof SearchFilters,
      key: string,
      label: (value: string) => string,
    ): Chip[] =>
      Object.entries(source[key] ?? {})
        .map(([value, n]) => ({ facet, value, label: label(value), count: n }))
        /*
         * A chip matching everything refines nothing, and one matching nothing
         * is a dead end. Both are dropped — the same rule the client-side
         * version used, now applied to real totals.
         */
        .filter((chip) => chip.count > 0 && (total === 0 || chip.count < total))

    return [
      ...collect(
        "category",
        "category",
        (v) => CATEGORY_LABELS.get(v) ?? titleCase(v),
      ),
      ...collect(
        "pet_type",
        "pet_types",
        (v) => PET_TYPE_LABELS.get(v) ?? titleCase(v),
      ),
      ...collect("brand", "brand", (v) => v),
    ]
      .sort(byCountDesc)
      .slice(0, 6)
  }, [baseFacets, facets])

  /**
   * ============================================================
   * RELATED SEARCHES
   * ============================================================
   *
   * Derived from the subcategory and brand facets of THIS result set rather
   * than from a hand-written list, so they are always terms the catalogue can
   * actually answer — a related search here never leads to an empty page.
   *
   * Subcategories lead because they are the useful sideways step ("puppy dental
   * chews" from "grain free puppy food"); brands fill the row out. Anything
   * already shown as a refinement chip is skipped, since the chip does the same
   * job better — it refines rather than starting a new search.
   */
  const relatedSearches = useMemo<string[]>(() => {
    const source = Object.keys(baseFacets).length > 0 ? baseFacets : facets

    const chipLabels = new Set(chips.map((chip) => chip.label.toLowerCase()))

    const ranked = (key: string, label: (value: string) => string) =>
      Object.entries(source[key] ?? {})
        .sort(([, a], [, b]) => b - a)
        .map(([value]) => label(value))

    const terms = [
      ...ranked("subcategory", titleCase),
      ...ranked("brand", (value) => value),
    ]

    const seen = new Set<string>()

    return terms
      .filter((term) => {
        const key = term.toLowerCase()
        if (key === trimmed.toLowerCase()) return false
        if (chipLabels.has(key)) return false
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 5)
  }, [baseFacets, facets, chips, trimmed])

  return (
    <div className="bg-[var(--kudlz-bg)]">
      {/* ==================================================
          NO SEARCH FIELD ON THIS PAGE, AT ANY WIDTH

          This page used to render a search field of its own. On
          desktop that was dropped first: the navbar already has
          one, directly above this, so the results page showed two
          identical fields holding the same query, and editing
          either one worked — it was never clear which was "the"
          search box.

          Below `md` the same field survived, on the reasoning
          that the navbar is hidden there and each page carried
          its own mobile header. That stopped being true when the
          root layout started rendering a mobile search field on
          every route: the second field came back, stacked
          directly under the layout's, one on top of the other.

          So there is none here now. The layout's copy reads `?q=`
          (see MobileSearchBar), which is why the phone still
          shows the current term above these results.
         ================================================== */}

      <div className="catalog-header kudlz-container pb-10 pt-4 md:pt-6">
        <h1 className="kudlz-heading text-[24px] md:text-[28px]">
          {trimmed ? <>{t("shop.search.results-for", "Results for")} &ldquo;{trimmed}&rdquo;</> : t("shop.search.search", "Search")}
        </h1>

        {trimmed && !isLoading && !error && (
          <p className="mt-1.5 text-[14px] text-[#8283ae]">
            {count} {count === 1 ? t("shop.list.product", "product") : t("shop.list.products-lower", "products")} {t("shop.search.found", "found")}
            {activeChip && <> · {t("shop.search.refined-by", "refined by")} {activeChip.label}</>}
          </p>
        )}

        {/* ==================================================
            REFINEMENT CHIPS
           ================================================== */}

        {chips.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <button
              type="button"
              onClick={() => setActiveChip(null)}
              aria-pressed={activeChip === null}
              className={`
                shrink-0 rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-colors
                ${
                  activeChip === null
                    ? "border-[var(--kudlz-coral)] bg-kudlz-coral-light text-kudlz-coral-ink"
                    : "border-[var(--kudlz-border)] bg-white text-[#64659b] hover:border-[#babbd2]"
                }
              `}
            >
              All
            </button>

            {chips.map((chip) => {
              const active =
                activeChip?.facet === chip.facet &&
                activeChip?.value === chip.value

              return (
                <button
                  key={`${chip.facet}:${chip.value}`}
                  type="button"
                  onClick={() => setActiveChip(active ? null : chip)}
                  aria-pressed={active}
                  className={`
                    shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-colors
                    ${
                      active
                        ? "border-[var(--kudlz-coral)] bg-kudlz-coral-light text-kudlz-coral-ink"
                        : "border-[var(--kudlz-border)] bg-white text-[#64659b] hover:border-[#babbd2]"
                    }
                  `}
                >
                  {chip.label}
                </button>
              )
            })}
          </div>
        )}

        {/* ==================================================
            RESULTS
           ================================================== */}

        <div className="mt-7">
          {!trimmed ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
                <SearchX
                  className="h-6 w-6 text-[#7c7daa]"
                  aria-hidden="true"
                />
              </span>
              <p className="kudlz-heading mt-4 text-[18px]">
                {t("shop.search.empty-title", "What are you looking for?")}
              </p>
              <p className="mt-1.5 text-[14px] text-[#8283ae]">
                {t("shop.search.empty-line", "Search for a brand, a food type, or your pet’s name for it.")}
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <Spinner
                className="h-8 w-8 text-[var(--kudlz-green)]"
                label={t("shop.search.searching", "Searching products")}
              />
            </div>
          ) : error ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <p className="kudlz-heading text-[18px]">{t("shop.search.unavailable", "Search is unavailable")}</p>
              <p className="mt-1.5 max-w-[380px] text-[14px] text-[#8283ae]">
                {t("shop.search.error-line", error)}
              </p>
              <button
                type="button"
                onClick={() => router.refresh()}
                className="mt-5 rounded-full bg-[var(--kudlz-green)] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--kudlz-green-hover)]"
              >
                {t("shop.search.try-again", "Try again")}
              </button>
              <div className="mt-4">
                <SuggestProductButton source="search_page" searchTerm={trimmed} />
              </div>
            </div>
          ) : products.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
                <SearchX
                  className="h-6 w-6 text-[#7c7daa]"
                  aria-hidden="true"
                />
              </span>
              <p className="kudlz-heading mt-4 text-[18px]">
                {t("shop.search.no-matches", "No matches for")} &ldquo;{trimmed}&rdquo;
              </p>
              <p className="mt-1.5 max-w-[400px] text-[14px] text-[#8283ae]">
                {t("shop.search.no-matches-line", "Check the spelling, try a broader word, or browse the full catalogue instead.")}
              </p>
              <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row">
                <Link
                  href="/products"
                  className="inline-flex min-h-[40px] items-center rounded-full bg-[var(--kudlz-green)] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--kudlz-green-hover)]"
                >
                  {t("shop.search.browse-all", "Browse all products")}
                </Link>
                <SuggestProductButton source="search_page" searchTerm={trimmed} />
              </div>
            </div>
          ) : (
            <>
              <ProductGrid
                products={products}
                onQuickView={setQuickView}
                variant="reference"
                columns={5}
              />

              {/* ==========================================
                  RELATED SEARCHES
                 ========================================== */}

              {relatedSearches.length > 0 && (
                <div className="mt-10 border-t border-[#f2f3f8] pt-6">
                  <h2 className="kudlz-heading text-[16px] md:text-[18px]">
                    Related searches
                  </h2>

                  <ul className="mt-3 flex flex-wrap gap-2">
                    {relatedSearches.map((term) => (
                      <li key={term}>
                        <Link
                          href={`/search?q=${encodeURIComponent(term)}`}
                          className="
                            inline-block rounded-full
                            border border-[var(--kudlz-border)] bg-white
                            px-4 py-2
                            text-[13.5px] text-[#51528e]
                            transition-colors hover:border-[#babbd2]
                          "
                        >
                          {term}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* The listing page is where filtering properly lives, so the
                  handoff is explicit rather than rebuilding a sidebar here. */}
              <div className="mt-8">
                <Link
                  href={`/products?q=${encodeURIComponent(trimmed)}`}
                  className="text-[13.5px] font-semibold text-[var(--kudlz-orange)] transition-opacity hover:opacity-75"
                >
                  Filter these results in the full catalogue →
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {quickView && (
        <QuickViewModal
          product={quickView}
          onClose={() => setQuickView(null)}
        />
      )}
    </div>
  )
}
