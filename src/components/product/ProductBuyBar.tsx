"use client"

/**
 * Quantity stepper + "Add to Cart" + "Buy Now", as one row.
 *
 * The redesign puts all three side by side instead of stacking a quantity block
 * above a single full-width button, and the same row has to render twice per
 * page — once in the buy box, once in the pinned mobile bar (where the stepper
 * is left out for room). Both detail pages drive it, so the cart behavior each
 * of them already had is passed in rather than reimplemented here:
 *
 * - `inCartQty` > 0 turns the primary button into "Go to Cart", the existing
 *   behavior on the real-catalogue page.
 * - `justAdded` shows the momentary "Added to cart" confirmation the demo
 *   catalogue page uses, because those items have no Medusa line to detect.
 *
 * "Buy Now" is only rendered when the caller supplies `onBuy`. A demo item with
 * no real SKU cannot be bought, and a button that cannot do what it says is
 * worse than no button.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import { Check, Minus, Plus, ShoppingBag } from "@/components/icons"
import Spinner from "@/components/Spinner"
import type { ReactNode } from "react"

export default function ProductBuyBar({
  quantity,
  maxQuantity = Infinity,
  onQuantityChange,
  onLimitReached,
  onAdd,
  onBuy,
  isAdding = false,
  isBuying = false,
  inCartQty = 0,
  justAdded = false,
  disabled = false,
  className = "",
  layout = "default",
  wishlist,
}: {
  quantity: number
  /** Stock limit for the stepper (KQA-19). */
  maxQuantity?: number
  /** Omitted in the pinned mobile bar, where there is no room for a stepper. */
  onQuantityChange?: (next: number) => void
  /**
   * "+" pressed at `maxQuantity`. When given, "+" stays tappable at the limit
   * so the caller can say why it stopped; without it "+" is simply disabled.
   */
  onLimitReached?: () => void
  onAdd: () => void
  /** Left out when the product cannot actually be checked out. */
  onBuy?: () => void
  isAdding?: boolean
  isBuying?: boolean
  /** Units of the selected variant already in the cart. */
  inCartQty?: number
  justAdded?: boolean
  disabled?: boolean
  className?: string
  layout?: "default" | "reference"
  wishlist?: ReactNode
}) {
  const t = usePageCopy("shop")
  const isInCart = inCartQty > 0
  const busy = isAdding || isBuying

  /* Dark green for both "already in your cart" states, matching the
     confirmation colour the rest of the storefront uses. */
  const addTone =
    isInCart || justAdded
      ? "border-kudlz-primary bg-kudlz-surface text-kudlz-primary"
      : "border-kudlz-coral bg-kudlz-coral text-kudlz-primary hover:brightness-95"

  return (
    <div data-layout={layout} className={`flex flex-wrap items-stretch gap-2.5 ${className}`}>
      {onQuantityChange && (
        <div
          data-quantity
          className="
            inline-flex
            h-[50px]
            shrink-0
            items-center

            overflow-hidden

            rounded-full

            border
            border-[#e3e4ed]

            bg-white
          "
        >
          <button
            type="button"
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            disabled={quantity <= 1}
            aria-label={t("shop.product.decrease-quantity", "Decrease quantity")}
            className="
              flex
              h-full
              w-10
              items-center
              justify-center

              text-kudlz-primary

              transition-colors

              hover:bg-kudlz-surface

              disabled:cursor-not-allowed
              disabled:text-[#c7c8db]
              disabled:hover:bg-transparent
            "
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="
              w-8

              text-center

              text-[14px]
              font-bold

              text-kudlz-primary
            "
          >
            {quantity}
          </span>

          <button
            type="button"
            onClick={() =>
              quantity >= maxQuantity
                ? onLimitReached?.()
                : onQuantityChange(Math.min(maxQuantity, quantity + 1))
            }
            disabled={quantity >= maxQuantity && !onLimitReached}
            aria-label={t("shop.product.increase-quantity", "Increase quantity")}
            className={`
              flex
              h-full
              w-10
              items-center
              justify-center

              transition-colors

              hover:bg-kudlz-surface

              ${quantity >= maxQuantity ? "text-[#c7c8db]" : "text-kudlz-primary"}
            `}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ======================================================
          ADD TO CART / GO TO CART
         ====================================================== */}

      <button
        type="button"
        onClick={onAdd}
        disabled={disabled || busy}
        className={`
          flex
          h-[50px]
          flex-1
          items-center
          justify-center
          gap-2

          rounded-full

          border

          px-4

          text-[13.5px]
          font-bold

          transition-all

          disabled:cursor-not-allowed
          disabled:opacity-60

          ${addTone}
        `}
      >
        {isAdding ? (
          <Spinner className="h-4 w-4 text-kudlz-coral-ink" label={t("shop.product.adding", "Adding to cart")} />
        ) : isInCart ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            {t("shop.product.go-to-cart", "Go to Cart")}
            <span className="text-[11.5px] font-medium opacity-80">
              ({inCartQty})
            </span>
          </>
        ) : justAdded ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            {t("shop.product.added", "Added to cart")}
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {t("shop.product.add-to-bag", "Add to bag")}
          </>
        )}
      </button>

      {wishlist && <div data-wishlist-slot>{wishlist}</div>}

      {/* ======================================================
          BUY NOW
         ====================================================== */}

      {onBuy && (
        <button
          data-buy-now
          type="button"
          onClick={onBuy}
          disabled={disabled || busy}
          className={`
            flex
            h-[50px]
            flex-1
            items-center
            justify-center
            gap-2

            rounded-full

            bg-kudlz-primary

            px-4

            text-[13.5px]
            font-bold

            text-white

            transition-all

            hover:opacity-90

            disabled:cursor-not-allowed
            disabled:opacity-60

            ${onQuantityChange ? "basis-full" : ""}
          `}
        >
          {isBuying ? (
            <Spinner className="h-4 w-4 text-white" label={t("shop.product.starting-checkout", "Starting checkout")} />
          ) : (
            t("shop.product.buy-now", "Buy now")
          )}
        </button>
      )}
    </div>
  )
}
