"use client"

/**
 * Mobile filter drawer.
 *
 * Existing functionality preserved:
 *
 * - Filters apply live
 * - Same FilterPanel as desktop
 * - Result count updates
 * - Clear All still resets filters
 * - Show Results simply closes the drawer
 */

import { X } from "@/components/icons"

import {
  EMPTY_FILTERS,
  FacetProducts,
  Filters,
  hasActiveFilters,
} from "@/components/products/filterTypes"

import FilterPanel from "@/components/products/FilterPanel"

export default function FilterDrawer({
  open,
  onClose,
  facetProducts,
  filters,
  onChange,
  resultCount,
}: {
  open: boolean
  onClose: () => void
  facetProducts: FacetProducts
  filters: Filters
  onChange: (next: Filters) => void
  resultCount: number
}) {
  if (!open) return null

  return (
    <div
      className="
        fixed
        inset-0
        z-50

        flex
        flex-col
        justify-end

        xl:hidden
      "
    >
      {/* BACKDROP */}

      <div
        className="
          absolute
          inset-0

          bg-[#06085e]/45

          backdrop-blur-[1px]
        "
        onClick={onClose}
        aria-hidden="true"
      />

      {/* DRAWER */}

      <div
        className="
          relative

          flex
          max-h-[88vh]
          flex-col

          overflow-hidden

          rounded-t-[24px]

          bg-kudlz-bg

          shadow-[0_-14px_40px_rgba(3,5,92,0.14)]
        "
      >
        {/* HEADER */}

        <div
          className="
            flex
            items-center
            justify-between

            border-b
            border-[#e6e7ef]

            bg-[#f2f3f8]

            px-5
            py-4
          "
        >
          <div>
            <p
              className="
                text-[8px]
                font-bold
                uppercase
                tracking-[0.14em]

                text-[#8889b2]
              "
            >
              Refine your search
            </p>

            <h2
              className="
                mt-0.5

                font-display
                text-[20px]
                font-semibold

                text-kudlz-primary
              "
            >
              Filters
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="
              flex
              h-9
              w-9
              items-center
              justify-center

              rounded-full

              border
              border-[#dddde9]

              bg-white

              text-[#7172a3]

              transition-colors

              hover:border-[#c2c2d7]
              hover:bg-[#f2f3f8]
              hover:text-kudlz-primary
            "
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* FILTER CONTENT */}

        <div
          className="
            flex-1
            overflow-y-auto

            bg-white

            px-5
            py-1
          "
        >
          <FilterPanel
            facetProducts={facetProducts}
            filters={filters}
            onChange={onChange}
          />
        </div>

        {/* FOOTER */}

        <div
          className="
            flex
            items-center
            gap-3

            border-t
            border-[#e3e4ed]

            bg-kudlz-bg

            px-5
            py-4
          "
        >
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            disabled={!hasActiveFilters(filters)}
            className="
              min-h-[42px]
              flex-1

              rounded-[10px]

              border
              border-[#bdbed4]

              bg-white

              px-4

              text-[11px]
              font-semibold

              text-[#535490]

              transition-colors

              hover:border-kudlz-primary
              hover:text-kudlz-primary

              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            Clear All
          </button>

          <button
            type="button"
            onClick={onClose}
            className="
              min-h-[42px]
              flex-1

              rounded-[10px]

              bg-kudlz-primary

              px-4

              text-[11px]
              font-semibold

              text-white

              transition-colors

              hover:bg-kudlz-dark
            "
          >
            Show {resultCount} {resultCount === 1 ? "Result" : "Results"}
          </button>
        </div>
      </div>
    </div>
  )
}
