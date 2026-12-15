"use client"

import { useCallback, useState } from "react"

import { PackageSearch } from "@/components/icons"
import { usePageCopy } from "@/lib/useSiteContent"
import type { ProductSuggestionSource } from "@/lib/api"
import ProductSuggestionModal from "./ProductSuggestionModal"

/**
 * The highlighted "Don't see your product?" trigger. Presentational only, for
 * a caller that has to own the modal itself — the header search dropdown
 * unmounts on any outside click, which a portalled modal counts as.
 */
export function SuggestProductTrigger({
  onClick,
  className = "",
}: {
  onClick: () => void
  className?: string
}) {
  const t = usePageCopy("shop")
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-kudlz-coral bg-kudlz-coral-light px-5 py-2.5 text-[13px] font-semibold text-kudlz-coral-ink shadow-[0_2px_10px_rgb(var(--k-coral)/0.22)] transition-colors hover:bg-kudlz-coral hover:text-white ${className}`}
    >
      <PackageSearch className="h-4 w-4" aria-hidden="true" />
      {t("shop.list.suggest-product", "Don't see your product?")}
    </button>
  )
}

/** Trigger and modal together, for pages where the button stays mounted. */
export default function SuggestProductButton({
  source,
  searchTerm,
  className,
}: {
  source: ProductSuggestionSource
  searchTerm?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  return (
    <>
      <SuggestProductTrigger onClick={() => setOpen(true)} className={className} />
      <ProductSuggestionModal open={open} onClose={close} source={source} searchTerm={searchTerm} />
    </>
  )
}
