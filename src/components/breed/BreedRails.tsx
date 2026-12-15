"use client"

/**
 * Every product shelf on a breed page, built from one catalogue fetch and
 * shown one at a time behind tabs.
 *
 * The page is server-rendered for its content and hands the breed down; the
 * catalogue is loaded in the browser through lib/useCatalogue, the same shared
 * loader the category grids use, so this adds no new data path to maintain.
 *
 * The honesty rule lives in the render: a card only wears the "Made for
 * <breed>" mark when lib/breedProducts.ts matched it on a real breed tag or a
 * breed name in the title. Everything else sits under a blurb that says what
 * it actually is.
 */

import { useMemo, useState } from "react"
import Link from "next/link"

import { useCatalogue } from "@/lib/useCatalogue"
import ProductCard from "@/components/ProductCard"
import { ArrowRight, PawPrint } from "@/components/icons"
import type { BreedProfile } from "@/lib/breeds"
import { buildBreedRails } from "@/lib/breedProducts"
import { usePageCopy } from "@/lib/useSiteContent"

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6"

const TAB_FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--breed-green)] focus-visible:ring-offset-2"

function GridSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[1/1.55] animate-pulse rounded-[18px] bg-[var(--breed-tint)]" />
      ))}
    </div>
  )
}

export default function BreedRails({ breed }: { breed: BreedProfile }) {
  const t = usePageCopy("shop-by-need")
  const { products, state } = useCatalogue()
  const [activeKey, setActiveKey] = useState<string>()

  const rails = useMemo(
    () => (products.length ? buildBreedRails(breed, products) : []),
    [breed, products]
  )

  if (state === "loading") {
    return (
      <div aria-busy="true">
        <div className="mb-6 flex gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-[var(--breed-tint)]" />
          ))}
        </div>
        <GridSkeleton />
      </div>
    )
  }

  /*
   * Two different empty states, because they are two different problems and a
   * shopper can act on one of them. "We could not reach the catalogue" is ours
   * to fix; "nothing stocked for this breed yet" is a real, honest answer that
   * should still offer somewhere useful to go.
   */
  if (state === "error") {
    return (
      <div className="rounded-[24px] bg-[var(--breed-tint)] p-8 text-center">
        <p className="text-[15px] font-semibold text-[var(--breed-ink)]">
          {t("shop-by-need.load-error", "We couldn't load the catalogue just now.")}
        </p>
        <p className="mx-auto mt-1.5 max-w-[46ch] text-[14px] text-[var(--kudlz-muted)]">
          {t("shop-by-need.load-error-line", "Please refresh the page — your cart and wishlist are unaffected.")}
        </p>
      </div>
    )
  }

  if (rails.length === 0) {
    return (
      <div className="rounded-[24px] bg-[var(--breed-tint)] p-8 text-center sm:p-10">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--breed-ink)]">
          <PawPrint className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-[16px] font-semibold text-[var(--breed-ink)]">
          {t("shop-by-need.nothing-stocked", "Nothing stocked for the {name} yet").replace("{name}", breed.name)}
        </p>
        <p className="mx-auto mt-2 max-w-[52ch] text-[14px] leading-relaxed text-[var(--kudlz-muted)]">
          {t("shop-by-need.nothing-stocked-line", "We haven't brought in products matched to this breed so far. The full {pet} range is still worth a look — most of it suits {name}s perfectly well.").replace("{pet}", breed.species === "dog" ? "dog" : "cat").replace(/\{name\}/g, breed.name)}
        </p>
        <Link
          href={breed.species === "dog" ? "/products?pet=dogs" : "/products?pet=cats"}
          className={`mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[var(--kudlz-coral)] px-5 text-[14px] font-semibold text-white ${TAB_FOCUS}`}
        >
          {t("shop-by-need.browse-all-pet", "Browse all {pet} products").replace("{pet}", breed.species === "dog" ? "dog" : "cat")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  const active = rails.find((r) => r.key === activeKey) ?? rails[0]
  const anyMatched = active.matches.some((m) => m.tier === "breed")

  return (
    <>
      {rails.length > 1 && (
        <div
          role="tablist"
          aria-label={t("shop-by-need.product-sections", "{name} product sections").replace("{name}", breed.name)}
          className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
          {rails.map((rail) => {
            const selected = rail.key === active.key
            return (
              <button
                key={rail.key}
                type="button"
                role="tab"
                id={`tab-${rail.key}`}
                aria-selected={selected}
                aria-controls="breed-shelf-panel"
                onClick={() => setActiveKey(rail.key)}
                className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors ${TAB_FOCUS} ${
                  selected
                    ? "bg-[var(--breed-ink)] text-white"
                    : "bg-white text-[var(--breed-ink)] shadow-[0_4px_14px_-6px_rgba(0,2,90,0.2)] hover:bg-[var(--breed-tint)]"
                }`}
              >
                {t(`shop-by-need.rail.${rail.key}`, rail.label)}
                <span
                  className={`rounded-full px-1.5 text-[12px] font-bold tabular-nums ${
                    selected ? "bg-white/20" : "bg-[var(--breed-tint)]"
                  }`}
                >
                  {rail.matches.length}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div id="breed-shelf-panel" role="tabpanel" aria-labelledby={rails.length > 1 ? `tab-${active.key}` : undefined}>
        <p className="mb-4 text-[14px] leading-relaxed text-[var(--kudlz-muted)]">{active.blurb}</p>

        <ul className={GRID}>
          {active.matches.map(({ product, tier }) => (
            <li key={product.id}>
              {/* Above the card, not on it: the card's own corners carry the discount and wishlist. */}
              {anyMatched && (
                <p className="mb-2 flex h-5 items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-[var(--kudlz-coral)]">
                  {tier === "breed" && (
                    <>
                      <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("shop-by-need.made-for", "Made for {name}").replace("{name}", breed.name)}
                    </>
                  )}
                </p>
              )}
              <ProductCard variant="reference" product={product} />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
