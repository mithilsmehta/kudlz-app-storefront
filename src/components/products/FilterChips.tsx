"use client"

import { usePageCopy, useShopLabel } from "@/lib/useSiteContent"
import { titleCase } from "@/lib/facetLabels"
import { X } from "@/components/icons"
import { BREEDS } from "@/lib/homeContent"
import { catsMenu, dogsMenu, findItemLabel } from "@/lib/taxonomy"

import {
  CATEGORY_OPTIONS,
  EMPTY_FILTERS,
  Filters,
  PET_TYPE_OPTIONS,
  PRICE_RANGES,
} from "@/components/products/filterTypes"

interface Chip {
  key: string
  label: string
  remove: () => void
}

export default function FilterChips({
  filters,
  categoryLabels,
  onChange,
}: {
  filters: Filters
  /** Names for the selected category handles (lib/productListing.ts). */
  categoryLabels: Record<string, string>
  onChange: (next: Filters) => void
}) {
  const t = usePageCopy("shop")
  const label = useShopLabel()
  const chips: Chip[] = []
  for (const tag of filters.tags) {
    chips.push({ key: tag, label: titleCase(tag.slice(tag.lastIndexOf(":") + 1)),
      remove: () => onChange({ ...filters, tags: filters.tags.filter((value) => value !== tag) }) })
  }

  // One pet is shown by the page's Dogs / Cats toggle; only a multi-pet URL needs chips to undo it.
  for (const value of filters.petType.length > 1 ? filters.petType : []) {
    const label =
      PET_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? value

    chips.push({
      key: `pet-${value}`,
      label,
      remove: () =>
        onChange({
          ...filters,
          petType: filters.petType.filter((v) => v !== value),
        }),
    })
  }

  for (const value of filters.category) {
    const label =
      CATEGORY_OPTIONS.find((o) => o.value === value)?.label ?? value

    chips.push({
      key: `cat-${value}`,
      label,
      remove: () =>
        onChange({
          ...filters,
          category: filters.category.filter((v) => v !== value),
        }),
    })
  }

  for (const slug of filters.subcategory) {
    const label =
      findItemLabel(dogsMenu, slug) ?? findItemLabel(catsMenu, slug) ?? slug

    chips.push({
      key: `sub-${slug}`,
      label,
      remove: () =>
        onChange({
          ...filters,
          subcategory: filters.subcategory.filter((v) => v !== slug),
        }),
    })
  }

  /* Labelled from the live tree, so a chip reads "Puppy Food" rather than the
     handle a shared URL carries. A handle the tree no longer knows falls back
     to itself, which is still removable. */
  for (const handle of filters.categoryHandles) {
    chips.push({
      key: `catnode-${handle}`,
      label: categoryLabels[handle] ?? handle,
      remove: () =>
        onChange({
          ...filters,
          categoryHandles: filters.categoryHandles.filter((h) => h !== handle),
        }),
    })
  }

  for (const slug of filters.breed) {
    const label = BREEDS.find((b) => b.slug === slug)?.name ?? slug

    chips.push({
      key: `breed-${slug}`,
      label,
      remove: () =>
        onChange({
          ...filters,
          breed: filters.breed.filter((v) => v !== slug),
        }),
    })
  }

  for (const brand of filters.brand) {
    chips.push({
      key: `brand-${brand}`,
      label: brand,
      remove: () =>
        onChange({
          ...filters,
          brand: filters.brand.filter((v) => v !== brand),
        }),
    })
  }

  if (filters.priceRange) {
    const range = PRICE_RANGES.find((r) => r.id === filters.priceRange)

    if (range) {
      chips.push({
        key: "price",
        label: range.label,
        remove: () =>
          onChange({
            ...filters,
            priceRange: null,
          }),
      })
    }
  }

  if (filters.inStockOnly) {
    chips.push({
      key: "stock",
      label: t("shop.list.in-stock-only", "In Stock Only"),
      remove: () =>
        onChange({
          ...filters,
          inStockOnly: false,
        }),
    })
  }

  if (chips.length === 0) return null

  return (
    <div
      className="
        no-scrollbar

        mb-4

        flex
        items-center
        gap-2

        overflow-x-auto
      "
    >
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="
            flex
            shrink-0
            items-center
            gap-1.5

            rounded-full

            border
            border-[#e0e0eb]

            bg-[#f2f3f8]

            px-3
            py-1.5

            text-[11px]
            font-semibold

            text-[#3b3d80]
          "
        >
          {label(chip.label)}

          <button
            type="button"
            onClick={chip.remove}
            aria-label={t("shop.list.remove-filter", "Remove {name} filter").replace("{name}", label(chip.label))}
            className="
              flex
              h-4
              w-4
              items-center
              justify-center

              rounded-full

              text-[#7576a6]

              transition-colors

              hover:bg-[#e3e3ed]
              hover:text-kudlz-primary
            "
          >
            <X className="h-2.5 w-2.5" aria-hidden="true" />
          </button>
        </span>
      ))}

      {chips.length >= 2 && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="
            shrink-0

            px-1

            text-[11px]
            font-semibold

            text-[#8283ae]

            transition-colors

            hover:text-kudlz-primary
          "
        >
          Clear All
        </button>
      )}
    </div>
  )
}
