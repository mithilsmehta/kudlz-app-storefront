"use client"

import Link from "next/link"
import { useState } from "react"

import { Product } from "@/lib/api"
import { getCheapestVariant } from "@/lib/productFacets"
import { formatProductPrice } from "@/components/ProductCard"
import { useCart } from "@/context/CartContext"
import { useWishlist } from "@/context/WishlistContext"

import { Heart, ShoppingBag } from "@/components/icons"

import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"

export default function ProductListItem({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const { has, toggle } = useWishlist()

  const [isAdding, setIsAdding] = useState(false)

  const isWishlisted = has(product.id)

  const variantId = getCheapestVariant(product)?.id

  const quickAdd = async () => {
    if (!variantId) return

    setIsAdding(true)

    try {
      await addToCart(variantId, 1, product.id)
    } catch (e) {
      console.log("Quick add error:", e)
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <li
      className="
        flex
        items-center
        gap-4

        rounded-[16px]

        border
        border-[#e1e1ec]

        bg-white

        p-3

        shadow-[0_3px_14px_rgba(22,24,104,0.035)]

        transition-all

        hover:border-[#dadae7]
        hover:shadow-[0_6px_18px_rgba(22,24,104,0.055)]

        sm:p-4
      "
    >
      {/* PRODUCT IMAGE */}

      <Link prefetch={false}
        href={`/product/${product.handle || product.id}`}
        className="
          relative

          h-24
          w-24
          shrink-0

          overflow-hidden

          rounded-[12px]

          bg-[#f2f3f8]

          sm:h-28
          sm:w-28
        "
      >
        <ProductImage
          src={product.thumbnail || product.images?.[0]?.url}
          alternates={product.images?.map((i) => i.url)}
          alt={product.title}
          sizes="112px"
        />
      </Link>

      {/* PRODUCT INFO */}

      <Link prefetch={false}
        href={`/product/${product.handle || product.id}`}
        className="
          min-w-0
          flex-1
        "
      >
        <span
          className="
            inline-block

            rounded-full

            bg-kudlz-surface

            px-2.5
            py-1

            text-[9px]
            font-bold
            uppercase
            tracking-[0.08em]

            text-[#5f6097]
          "
        >
          {product.categories?.[0]?.name || "Collection"}
        </span>

        <p
          className="
            mt-2

            line-clamp-2

            text-[13px]
            font-semibold
            leading-5

            text-[#101264]

            sm:text-[14px]
          "
        >
          {product.title}
        </p>

      </Link>

      {/* PRICE + WISHLIST + ADD */}

      <div
        className="
          flex
          shrink-0
          flex-col
          items-end
          gap-3
        "
      >
        <span
          className="
            text-[14px]
            font-bold

            text-kudlz-primary

            sm:text-[15px]
          "
        >
          {formatProductPrice(product)}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggle(product.id)}
            aria-pressed={isWishlisted}
            aria-label={
              isWishlisted
                ? `Remove ${product.title} from wishlist`
                : `Add ${product.title} to wishlist`
            }
            className="
              flex
              h-[34px]
              w-[34px]
              items-center
              justify-center

              rounded-[9px]

              border
              border-[#e1e1ec]

              bg-white

              text-[#7576a6]

              transition-colors

              hover:border-[#cecfdf]
              hover:bg-[#f2f3f8]
              hover:text-[#b55b55]

              focus:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#4e508d]
            "
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? "fill-[#b55b55] text-[#b55b55]" : ""}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={quickAdd}
            disabled={isAdding || !variantId}
            className="
              flex
              min-h-[34px]
              items-center
              gap-1.5

              rounded-[9px]

              bg-kudlz-primary

              px-3
              py-1.5

              text-[11px]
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
                  h-3.5
                  w-3.5

                  text-white
                "
                label="Adding to cart"
              />
            ) : (
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Add
          </button>
        </div>
      </div>
    </li>
  )
}
