"use client"

/**
 * ============================================================
 * KUDLZ — PRODUCT FILTER PANEL
 * ============================================================
 *
 * Shared by FilterSidebar (desktop) and FilterDrawer (mobile).
 *
 * Pet type and category are not here: /products shows them above the grid as
 * the Dogs / Cats toggle and the aisle pills. Breed and the mega-menu
 * subcategory have no control of their own; they still filter when a link
 * sets them in the URL, and FilterChips shows them so they can be cleared.
 *
 * Every count comes in `counts`, worked out on the server over the products
 * that pass every filter except that group's own — so a number is what
 * ticking it would show.
 */

import { usePageCopy, useShopLabel } from "@/lib/useSiteContent"
import { TAG_GROUPS, type TagGroup } from "@/lib/productTags"
import { titleCase } from "@/lib/facetLabels"
import FilterGroup from "@/components/products/FilterGroup"
import {
  FacetCounts,
  Filters,
  PRICE_RANGES,
  toggleValue,
} from "@/components/products/filterTypes"

/** A list row: a visually hidden native input, so keyboard and screen readers get a real checkbox/radio. */
function OptionRow({
  type,
  name,
  label,
  count,
  checked,
  onChange,
}: {
  type: "checkbox" | "radio"
  name: string
  label: string
  count: number
  checked: boolean
  onChange: () => void
}) {
  return (
    <label
      className={`flex min-h-[32px] cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 text-[14px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#aaaac8] ${
        checked
          ? "bg-[#f2f3f8] font-bold text-[#00025a]"
          : "font-medium text-[#00025a] hover:bg-[#f7f7fb]"
      }`}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span className="truncate">{label}</span>
      <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#8283ae]">{count}</span>
    </label>
  )
}

export default function FilterPanel({
  counts: facetCounts,
  filters,
  onChange,
}: {
  counts: FacetCounts
  filters: Filters
  onChange: (next: Filters) => void
}) {
  const t = usePageCopy("shop")
  const label = useShopLabel()
  const brandCounts = facetCounts.brand
  const brands = Object.keys(brandCounts).sort((a, b) => brandCounts[b] - brandCounts[a] || a.localeCompare(b))
  const priceCounts = facetCounts.price

  return (
    <div>
      {(Object.keys(TAG_GROUPS) as TagGroup[]).map((group) => {
        const counts = facetCounts.tags[group] ?? {}
        const selected = filters.tags.filter((tag) => tag.startsWith(`${group}:`)).map((tag) => tag.slice(group.length + 1))
        const options = [...new Set([...Object.keys(counts), ...selected])].sort()
        if (!options.length) return null
        return (
          <FilterGroup key={group} title={TAG_GROUPS[group]}>
            <div className="flex flex-wrap gap-2">
              {options.map((value) => {
                const tag = `${group}:${value}`
                const on = filters.tags.includes(tag)
                const count = counts[value] ?? 0
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    disabled={!on && count === 0}
                    onClick={() => onChange({ ...filters, tags: toggleValue(filters.tags, tag) })}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#aaaac8] disabled:cursor-not-allowed disabled:opacity-50 ${
                      on ? "bg-[#00025a] text-white" : "bg-white text-[#00025a] hover:bg-[#f2f3f8]"
                    }`}
                  >
                    {titleCase(value)}
                    <span className={`rounded-full px-1.5 text-[11px] font-bold tabular-nums ${on ? "bg-white/20" : "bg-[#f2f3f8]"}`}>
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </FilterGroup>
        )
      })}

      {brands.length > 0 && (
        <FilterGroup title={t("shop.list.brand", "Brand")}>
          <div className="max-h-[260px] space-y-0.5 overflow-y-auto pr-1">
            {brands.map((brand) => (
              <OptionRow
                key={brand}
                type="checkbox"
                name="brand"
                label={brand}
                count={brandCounts[brand]}
                checked={filters.brand.includes(brand)}
                onChange={() => onChange({ ...filters, brand: toggleValue(filters.brand, brand) })}
              />
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title={t("shop.list.price", "Price")}>
        <div className="space-y-0.5">
          {PRICE_RANGES.map((range) => (
            <OptionRow
              key={range.id}
              type="radio"
              name="price-range"
              label={label(range.label)}
              count={priceCounts[range.id] ?? 0}
              checked={filters.priceRange === range.id}
              // Clicking the selected range again clears it.
              onChange={() => onChange({ ...filters, priceRange: filters.priceRange === range.id ? null : range.id })}
            />
          ))}
        </div>
      </FilterGroup>
    </div>
  )
}
