"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Product } from "@/lib/api"
import { getCheapestVariant } from "@/lib/productFacets"

import { formatProductMrp, formatProductPrice } from "@/components/ProductCard"

import { useCart } from "@/context/CartContext"


import { X, Star, Minus, Plus, ShoppingBag, Check } from "@/components/icons"

import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"
import { useFocusTrap } from "@/lib/useFocusTrap"

export default function QuickViewModal({
  product,
  onClose,
}: {
  product: Product
  onClose: () => void
}) {
  const { addToCart, lineItemForVariant } = useCart()
  const router = useRouter()

  const [quantity, setQuantity] = useState(1)

  const [isAdding, setIsAdding] = useState(false)

  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, true)

  const previouslyFocused = useRef<HTMLElement | null>(null)

  const variantId = getCheapestVariant(product)?.id
  // Already in the cart? Add to Cart becomes Go to Cart, as on the product page.
  const isInCart = Boolean(variantId && lineItemForVariant(variantId))

  /**
   * Existing modal transition state.
   */

  const [entered, setEntered] = useState(false)

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement

    closeButtonRef.current?.focus()

    const raf = requestAnimationFrame(() => setEntered(true))

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("keydown", onKeyDown)

    return () => {
      cancelAnimationFrame(raf)

      document.removeEventListener("keydown", onKeyDown)

      previouslyFocused.current?.focus()
    }
  }, [onClose])

  const quickAdd = async () => {
    if (!variantId) return

    setIsAdding(true)

    try {
      await addToCart(variantId, quantity, product.id)

      onClose()
    } catch (e) {
      console.log("Quick add error:", e)
    } finally {
      setIsAdding(false)
    }
  }

  const modal = (
    <div
      data-home-vision-surface
      className="
        fixed
        inset-0
        z-50

        flex
        items-center
        justify-center

        bg-[#0a0b60]/55

        p-4

        backdrop-blur-[2px]
      "
      onClick={onClose}
    >
      <div ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${product.title} quick view`}
        onClick={(e) => e.stopPropagation()}
        className={`
          w-full
          max-w-[760px]

          max-h-[calc(100dvh-2rem)]
          overflow-y-auto

          rounded-[22px]

          border
          border-[#dfdfea]

          bg-kudlz-bg

          shadow-[0_24px_70px_rgba(6,7,94,0.22)]

          transition-all
          duration-200

          ${entered ? "scale-100 opacity-100" : "scale-95 opacity-0"}
        `}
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
            py-3
          "
        >
          <p
            className="
              text-[9px]
              font-bold
              uppercase
              tracking-[0.14em]

              text-[#8889b2]
            "
          >
            Quick View
          </p>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="
              flex
              h-8
              w-8
              items-center
              justify-center

              rounded-full

              bg-white

              text-[#7374a4]

              transition-colors

              hover:bg-kudlz-surface
              hover:text-kudlz-primary
            "
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* CONTENT */}

        <div
          className="
            grid
            gap-4

            p-4

            md:gap-6
            md:p-5

            md:grid-cols-2
            md:p-6
          "
        >
          {/* IMAGE */}

          <div
            className="
              relative

              aspect-square
              w-full
              max-w-[150px]
              mx-auto

              md:max-w-none

              overflow-hidden

              rounded-[18px]

              bg-[#f2f3f8]
            "
          >
            <ProductImage
              src={product.thumbnail || product.images?.[0]?.url}
              alt={product.title}
              priority
              sizes="(max-width: 767px) 150px, 380px"
            />
          </div>

          {/* DETAILS */}

          <div
            className="
              flex
              flex-col
              justify-center
            "
          >
            <span
              className="
                w-fit

                rounded-full

                bg-kudlz-surface

                px-2.5
                py-1

                text-[9px]
                font-bold
                uppercase
                tracking-[0.1em]

                text-[#5f6097]
              "
            >
              {product.categories?.[0]?.name || "Collection"}
            </span>

            <h2
              className="
                mt-3

                font-display
                text-[19px]
                md:text-[24px]
                font-semibold
                leading-tight

                text-kudlz-primary
              "
            >
              {product.title}
            </h2>

            {/* PRICE */}

            <p
              className="
                mt-2
                md:mt-4

                text-[18px]
                md:text-[22px]
                font-bold

                text-kudlz-primary
              "
            >
            {formatProductMrp(product) && (<span className="mr-2 text-[14px] text-[#7e7fab] line-through">{formatProductMrp(product)}</span>)}
              {formatProductPrice(product)}
            </p>

            {/* DESCRIPTION */}

            {product.description && (
              <p
                className="
                  mt-3

                  line-clamp-2
                  md:line-clamp-3

                  text-[12px]
                  leading-5

                  text-[#65669b]
                "
              >
                {product.description}
              </p>
            )}

            {/* QUANTITY + ADD */}

            <div
              className="
                mt-4
                md:mt-6

                flex
                items-center
                gap-3
              "
            >
              <div
                className="
                  flex
                  h-10
                  items-center

                  overflow-hidden

                  rounded-[10px]

                  border
                  border-[#d4d4e3]

                  bg-white
                "
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="
                    flex
                    h-full
                    w-9
                    items-center
                    justify-center

                    text-[#5a5c94]

                    transition-colors

                    hover:bg-[#f2f3f8]
                    hover:text-kudlz-primary
                  "
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <span
                  className="
                    w-8

                    text-center
                    text-[12px]
                    font-semibold

                    text-[#31337a]
                  "
                >
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="
                    flex
                    h-full
                    w-9
                    items-center
                    justify-center

                    text-[#5a5c94]

                    transition-colors

                    hover:bg-[#f2f3f8]
                    hover:text-kudlz-primary
                  "
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={isInCart ? () => { onClose(); router.push("/cart") } : quickAdd}
                disabled={isAdding || !variantId}
                className="
                  flex
                  min-h-[40px]
                  flex-1
                  items-center
                  justify-center
                  gap-2

                  rounded-[10px]

                  bg-kudlz-primary

                  px-4

                  text-[12px]
                  font-semibold

                  text-white

                  transition-colors

                  hover:bg-kudlz-dark

                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {isAdding ? (
                  <Spinner
                    className="
                      h-4
                      w-4

                      text-white
                    "
                    label="Adding to cart"
                  />
                ) : isInCart ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                )}
                {isInCart ? "Go to Cart" : "Add to Cart"}
              </button>
            </div>

            {/* FULL DETAILS */}

            <Link prefetch={false}
              href={`/product/${product.handle || product.id}`}
              className="
                mt-5

                w-fit

                text-[11px]
                font-semibold

                text-[#3b3d80]

                transition-colors

                hover:text-kudlz-primary
                hover:underline
              "
            >
              View Full Details &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
  // Scene filters create containing blocks; keep the homepage dialog on the viewport.
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-home-vision")
    ? createPortal(modal, document.body)
    : modal
}


