"use client"

/**
 * Desktop container around FilterPanel: a sticky card, XL screens only (the
 * FilterDrawer covers smaller ones). Clear all resets to EMPTY_FILTERS.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import {
  EMPTY_FILTERS,
  FacetCounts,
  Filters,
  hasActiveFilters,
} from "@/components/products/filterTypes"
import FilterPanel from "@/components/products/FilterPanel"

export default function FilterSidebar({
  counts,
  filters,
  onChange,
}: {
  counts: FacetCounts
  filters: Filters
  onChange: (next: Filters) => void
}) {
  const t = usePageCopy("shop")
  return (
    <aside className="catalog-filters sticky top-24 hidden h-fit w-[240px] shrink-0 rounded-[24px] bg-white p-5 shadow-[0_8px_28px_-12px_rgba(0,2,90,0.18)] ring-1 ring-[rgba(0,2,90,0.04)] xl:block">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#00025a]">{t("shop.list.filters", "Filters")}</h2>
        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="text-[13px] font-semibold text-[#535490] underline-offset-2 hover:text-[#00025a] hover:underline"
          >
            {t("shop.list.clear-all", "Clear all")}
          </button>
        )}
      </div>

      <FilterPanel counts={counts} filters={filters} onChange={onChange} />
    </aside>
  )
}
