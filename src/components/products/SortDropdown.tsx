"use client"

import { usePageCopy, useShopLabel } from "@/lib/useSiteContent"
import { ChevronDown } from "@/components/icons"

import { SORT_OPTIONS, SortKey } from "@/components/products/filterTypes"

export default function SortDropdown({
  value,
  onChange,
}: {
  value: SortKey
  onChange: (value: SortKey) => void
}) {
  const t = usePageCopy("shop")
  const label = useShopLabel()
  return (
    <label
      className="
        catalog-sort
        relative

        flex
        h-10
        items-center

        rounded-[10px]

        border
        border-[#e3e4ed]

        bg-white

        px-3.5

        text-[13px]
        font-semibold

        text-[#52538f]

        transition-colors

        hover:border-[#aeafcb]
      "
    >
      <span className="mr-1.5 whitespace-nowrap text-[13px] font-medium text-[#8283ae]">{t("shop.list.sort-by", "Sort by")}</span>

      <select
        aria-label={t("shop.list.sort-products", "Sort products")}
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="
          min-h-6
          cursor-pointer

          appearance-none

          bg-transparent

          pr-6

          text-[13px]
          font-semibold

          text-[#52538f]

          outline-none
        "
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {label(opt.label)}
          </option>
        ))}
      </select>

      <ChevronDown
        className="
          pointer-events-none

          absolute
          right-3

          h-3.5
          w-3.5

          text-[#8889b2]
        "
        aria-hidden="true"
      />
    </label>
  )
}
