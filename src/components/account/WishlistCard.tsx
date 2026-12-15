"use client"

/**
 * One saved product, as it appears on the wishlist page.
 *
 * Deliberately NOT the catalogue's ProductCard. That card is built around
 * browsing — quick view, an icon-only add button, a category chip — whereas
 * this one is built around acting on something already chosen: the brand and
 * price are the information, and the primary action is a full-width
 * "Move to Cart".
 *
 * "MOVE", NOT "ADD". The button matches the reference design's label: the item
 * goes into the cart AND leaves the wishlist, because a saved item that is now
 * in the cart is no longer something to decide about later. The heart in the
 * corner is still there for removing without buying.
 *
 * Price and availability are read from the live Medusa product — the same
 * `formatProductPrice` the catalogue card uses — not from anything cached
 * alongside the saved id, so a price change or a product going variant-less is
 * reflected here.
 */

import Link from "next/link"

import type { Product } from "@/lib/api"
import { getCheapestVariant } from "@/lib/productFacets"

import { Heart, ShoppingBag } from "@/components/icons"

import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"
import { formatProductPrice } from "@/components/ProductCard"

export default function WishlistCard({
  product,
  isMoving,
  onMoveToCart,
  onRemove,
}: {
  product: Product
  isMoving: boolean
  onMoveToCart: () => void
  onRemove: () => void
}) {
  const variantId = getCheapestVariant(product)?.id

  /* No purchasable variant means nothing to add — the card stays, so the
     customer can still see what they saved and remove it themselves. */
  const isAvailable = Boolean(variantId)

  const brand =
    (typeof product.metadata?.brand === "string"
      ? product.metadata.brand
      : undefined) ||
    product.categories?.[0]?.name ||
    "KUDLZ"

  return (
    <div
      data-account-card
      className="
        group
        relative

        flex
        h-full
        flex-col

        overflow-hidden

        rounded-[28px]

        border
        border-[#e0e0eb]

        bg-white

        shadow-[0_3px_14px_rgba(27,28,107,0.035)]

        transition-all
        duration-200

        hover:-translate-y-[2px]
        hover:shadow-[0_10px_24px_rgba(27,28,107,0.07)]
      "
    >
      {/* ==================================================
          REMOVE (the filled heart in the design)
         ================================================== */}

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${product.title} from wishlist`}
        className="
          absolute
          right-2.5
          top-2.5
          z-20

          flex
          h-8
          w-8
          items-center
          justify-center

          rounded-full

          border
          border-white/80

          bg-white/95

          text-[#b55b55]

          shadow-[0_2px_8px_rgba(14,16,99,0.08)]

          backdrop-blur-sm

          transition-all

          hover:scale-105
          hover:bg-[#fff3e6]

          focus:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#4e508d]
        "
      >
        <Heart
          className="h-4 w-4 fill-[#b55b55] text-[#b55b55]"
          aria-hidden="true"
        />
      </button>

      {/* ==================================================
          IMAGE + DETAILS
         ================================================== */}

      <Link
        href={`/product/${product.handle || product.id}`}
        className="block"
      >
        <div
          className="
            relative

            aspect-[1/0.82]
            w-full

            overflow-hidden

            bg-[#fff3e6]
          "
        >
          <ProductImage
            src={product.thumbnail || product.images?.[0]?.url}
            alt={product.title}
            sizes="
              (max-width: 639px) 50vw,
              (max-width: 1023px) 33vw,
              260px
            "
            imageClassName="
              transition-transform
              duration-300

              group-hover:scale-[1.04]
            "
          />
        </div>

        <div className="px-3.5 pb-1 pt-3">
          <span
            className="
              block
              truncate

              text-[11.5px]
              font-semibold

              text-[#9495ba]
            "
          >
            {brand}
          </span>

          <p
            className="
              mt-1

              line-clamp-2
              min-h-[36px]

              text-[13.5px]
              font-semibold
              leading-[18px]

              text-[#00025a]

              sm:text-[14px]
            "
          >
            {product.title}
          </p>
        </div>
      </Link>

      {/* ==================================================
          PRICE + MOVE TO CART
         ================================================== */}

      <div className="mt-auto px-3.5 pb-3.5 pt-2">
        <span
          className="
            block
            truncate

            text-[15px]
            font-bold

            text-kudlz-primary
          "
        >
          {isAvailable ? formatProductPrice(product) : "Currently unavailable"}
        </span>

        <button
          type="button"
          onClick={onMoveToCart}
          disabled={!isAvailable || isMoving}
          className="
            mt-3

            flex
            h-10
            w-full
            items-center
            justify-center
            gap-2

            rounded-[10px]

            bg-kudlz-coral

            text-[13.5px]
            font-bold

            text-kudlz-primary

            shadow-[0_3px_10px_rgba(82,84,143,0.18)]

            transition-all

            hover:bg-[#ff7b00]

            active:scale-[0.985]

            focus:outline-none
            focus-visible:ring-2
            focus-visible:ring-[#4e508d]
            focus-visible:ring-offset-2

            disabled:cursor-not-allowed
            disabled:opacity-55
            disabled:hover:bg-kudlz-coral
          "
        >
          {isMoving ? (
            <Spinner className="h-4 w-4 text-kudlz-primary" label="Moving to cart" />
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {isAvailable ? "Move to Cart" : "Unavailable"}
            </>
          )}
        </button>
      </div>
    </div>
  )
}
