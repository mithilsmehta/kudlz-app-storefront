"use client"

/**
 * Catalogue product card.
 *
 * Existing functionality preserved:
 *
 * - Real Medusa product data
 * - Existing product price formatting
 * - Wishlist toggle
 * - Product detail navigation
 * - Quick View
 * - First-variant quick add to cart
 * - Loading state while adding
 * - Existing accessibility labels
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useState } from "react"

import { Product } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { getBrand, getCheapestVariant, getMrp, type PetType } from "@/lib/productFacets"
import { productForPet, productHref } from "@/lib/petVariants"
import { displayTitle } from "@/lib/productTitle"
import { getHighlightTag, getProductCardTags } from "@/lib/productTags"

import { useCart } from "@/context/CartContext"
import { useWishlist } from "@/context/WishlistContext"

import { Plus, Minus } from "lucide-react"
import { ShoppingBag, Heart, Star } from "@/components/icons"

import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"

/* Loaded on first use, and lazily so ProductCard and the modal (which imports its price helpers) do not import each other. */
const QuickViewModal = dynamic(() => import("@/components/products/QuickViewModal"), { ssr: false })

/**
 * Existing price logic.
 * No functionality changed here.
 */
export const formatProductPrice = (product: Product): string => {
  const calc = getCheapestVariant(product)?.calculated_price

  if (calc?.calculated_amount) {
    return formatCurrency(calc.calculated_amount, calc.currency_code)
  }

  const price = getCheapestVariant(product)?.prices?.[0]

  if (price?.amount) {
    return formatCurrency(price.amount, price.currency_code)
  }

  return "Price unavailable"
}

/** The MRP (original list price) before any discount, or null if there is no discount to show. */
export const formatProductMrp = (product: Product): string | null => {
  const calc = getCheapestVariant(product)?.calculated_price
  const mrp = getMrp(product, getCheapestVariant(product))
  const sell = calc?.calculated_amount ?? getCheapestVariant(product)?.prices?.[0]?.amount
  if (mrp && sell && mrp > sell) {
    return formatCurrency(mrp, calc?.currency_code || "inr")
  }
  return null
}

/** Percent off, from the same two figures as the struck-through MRP, or null when there is no markdown. */
export const getDiscountPercent = (product: Product): number | null => {
  const calc = getCheapestVariant(product)?.calculated_price
  const mrp = getMrp(product, getCheapestVariant(product))
  const sell = calc?.calculated_amount ?? getCheapestVariant(product)?.prices?.[0]?.amount
  if (!mrp || !sell || mrp <= sell) return null
  const percent = Math.round(((mrp - sell) / mrp) * 100)
  return percent > 0 ? percent : null
}

export default function ProductCard({
  product: listedProduct,
  onQuickView,
  variant = "default",
  compact = false,
  pet,
  priorityImage = false,
}: {
  product: Product
  onQuickView?: (product: Product) => void
  /**
   * "search" adds a brand line above the title and a star rating below it, the
   * way the search results design shows a card.
   *
   * OPT-IN, defaulting to "default", so the six other places that render a
   * ProductCard are untouched by this. A card is a dense thing; adding two more
   * lines to every one of them to serve one page would be the wrong trade.
   */
  variant?: "default" | "search" | "reference"
  /** Denser layout for curated offer campaign rows. */
  compact?: boolean
  /** Load this card's picture eagerly: for the first row, which is on screen at once. */
  priorityImage?: boolean
  /**
   * The pet the listing is for (Cats › Kurtas, /products?pet=cats). A product
   * made for both pets then shows only that pet's photo, size and price, and
   * links to its page with the same pet. See lib/petVariants.ts.
   */
  pet?: PetType | null
}) {
  const t = usePageCopy("shop")
  const product = productForPet(listedProduct, pet)
  const shown = formatProductPrice(product)
  const price = shown === "Price unavailable" ? t("shop.list.price-unavailable", shown) : shown

  const { addToCart, lineItemForVariant, updateQuantity, removeItem } = useCart()

  const { has, toggle } = useWishlist()

  const [isAdding, setIsAdding] = useState(false)

  /*
   * Quick View on every card, whichever page renders it. A listing that manages its own modal passes
   * `onQuickView`; every other card (category, brand, mega-menu pages) opens the same modal itself.
   */
  const [localQuickView, setLocalQuickView] = useState<Product | null>(null)
  const openQuickView = onQuickView ?? setLocalQuickView
  const quickViewModal = localQuickView ? <QuickViewModal product={localQuickView} onClose={() => setLocalQuickView(null)} /> : null

  const isWishlisted = has(product.id)

  const brand = getBrand(product)
  const highlight = getHighlightTag(product)
  const discount = getDiscountPercent(product)
  const tagLabels = getProductCardTags(product).slice(0, compact ? 1 : 2)

  const variantId = getCheapestVariant(product)?.id

  /**
   * Existing quick-add behavior.
   * Adds the first variant directly
   * to the cart.
   */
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

  if (variant === "reference") {
    const line = variantId ? lineItemForVariant(variantId, "one_time") : undefined
    return <><article className="card sq" data-pointer-card>
      <Link prefetch={false} href={productHref(product, pet)} className="img"><ProductImage src={product.thumbnail || product.images?.[0]?.url} alternates={product.images?.map((i) => i.url)} alt={product.title} sizes="(max-width: 640px) 46vw, 250px" priority={priorityImage} /></Link>
      {discount && <span className="off">{discount}% off</span>}
      <button type="button" className="wish" aria-pressed={isWishlisted} aria-label={t("shop.list.save-to-wishlist", "Save {name} to wishlist").replace("{name}", product.title)} onClick={() => toggle(product.id)}><Heart className="ico" fill={isWishlisted ? "currentColor" : "none"} /></button>
      <p className="brand">{brand || product.categories?.[0]?.name || "Kudlz"}</p>
      <h4 className="title"><Link prefetch={false} href={productHref(product, pet)} title={product.title}>{displayTitle(product.title, brand)}</Link></h4>
      <div className="foot"><span className="price">{price}{formatProductMrp(product) && <s>{formatProductMrp(product)}</s>}</span>
        {line ? <div className="qty" role="group" aria-label={t("shop.list.in-bag", "{name} in bag").replace("{name}", product.title)}><button type="button" disabled={isAdding} aria-label={t("shop.product.decrease-quantity", "Decrease quantity")} onClick={async () => { setIsAdding(true); try { if (line.quantity <= 1) await removeItem(line.id); else await updateQuantity(line.id, line.quantity - 1) } catch (error) { console.log("Quantity update failed:", error) } finally { setIsAdding(false) } }}><Minus className="ico" /></button><b aria-live="polite">{line.quantity}</b><button type="button" disabled={isAdding} aria-label={t("shop.product.increase-quantity", "Increase quantity")} onClick={quickAdd}><Plus className="ico" /></button></div> : <button type="button" className="add" disabled={isAdding || !variantId} aria-label={t("shop.list.add-to-bag-label", "Add {name} to bag").replace("{name}", product.title)} onClick={quickAdd}>{isAdding ? <Spinner className="h-4 w-4" /> : <Plus className="ico" />}</button>}
      </div>
      <button type="button" className="zip-quick" onClick={() => openQuickView(product)}>{t("shop.list.quick-view", "Quick view")}</button>
    </article>{quickViewModal}</>
  }

  return (
    <>
    <div
      data-pointer-card
      className={`
        group
        relative

        flex
        h-full
        flex-col

        overflow-hidden

        ${compact ? "rounded-[12px]" : "rounded-[16px]"}

        border
        border-[#e0e0eb]

        bg-white

        shadow-[0_3px_14px_rgba(27,28,107,0.035)]

        transition-all
        duration-200

        hover:-translate-y-[2px]
        hover:border-[#d8d8e6]
        hover:shadow-[0_10px_24px_rgba(27,28,107,0.07)]
      `}
    >
      {/* =========================================================
          WISHLIST BUTTON
         ========================================================= */}

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()

          toggle(product.id)
        }}
        aria-pressed={isWishlisted}
        aria-label={
          isWishlisted
            ? t("shop.list.remove-from-wishlist", "Remove {name} from wishlist").replace("{name}", product.title)
            : t("shop.list.add-to-wishlist", "Add {name} to wishlist").replace("{name}", product.title)
        }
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

          text-[#7576a6]

          shadow-[0_2px_8px_rgba(14,16,99,0.08)]

          backdrop-blur-sm

          transition-all

          hover:scale-105
          hover:bg-[#f2f3f8]
          hover:text-[#b55b55]

          focus:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#4e508d]
        "
      >
        <Heart
          className={`
            h-4
            w-4

            ${isWishlisted ? "fill-[#b55b55] text-[#b55b55]" : ""}
          `}
          aria-hidden="true"
        />
      </button>

      {/* =========================================================
          PRODUCT LINK
         ========================================================= */}

      <Link prefetch={false}
        href={productHref(product, pet)}
        className="
          block
          flex-1
        "
      >
        {/* =======================================================
            PRODUCT IMAGE
           ======================================================= */}

        <div
          className={`
            relative

            ${compact ? "aspect-square" : "aspect-[1/1.08]"}
            w-full

            overflow-hidden

            bg-[#f2f3f8]
          `}
        >
          <ProductImage
            src={product.thumbnail || product.images?.[0]?.url} alternates={product.images?.map((i) => i.url)}
            alt={product.title}
            priority={priorityImage}
            sizes="
              (max-width: 767px) 50vw,
              (max-width: 1279px) 33vw,
              240px
            "
            imageClassName="
              transition-transform
              duration-300

              group-hover:scale-[1.04]
            "
          />

          {/* TAGS — highlight first (filled), the rest outlined */}

          {(discount || highlight) && (
            <div
              className="
                pointer-events-none
                absolute
                left-2.5
                top-2.5
                z-10

                flex
                max-w-[calc(100%-3.5rem)]
                flex-col
                items-start
                gap-1
              "
            >
              {discount && (
                <span
                  className="
                    rounded-full

                    bg-[#b55b55]

                    px-2
                    py-1

                    text-[10px]
                    font-semibold
                    uppercase
                    leading-none
                    tracking-[0.06em]

                    text-white

                    shadow-[0_2px_6px_rgba(14,16,99,0.12)]
                  "
                >
                  {discount}% OFF
                </span>
              )}
              {highlight && (
                <span
                  className="
                    rounded-full

                    bg-[#4e508d]

                    px-2
                    py-1

                    text-[10px]
                    font-semibold
                    uppercase
                    leading-none
                    tracking-[0.06em]

                    text-white

                    shadow-[0_2px_6px_rgba(14,16,99,0.12)]
                  "
                >
                  {highlight}
                </span>
              )}

            </div>
          )}

          {/* ===============================================
              QUICK VIEW
             =============================================== */}

          {(
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()

                openQuickView(product)
              }}
              className="
                absolute
                inset-x-3
                bottom-3

                hidden

                translate-y-1

                rounded-[9px]

                border
                border-white/70

                bg-white/95

                py-2

                text-[11px]
                font-semibold

                text-[#3b3d80]

                opacity-0

                shadow-[0_4px_12px_rgba(21,23,104,0.10)]

                backdrop-blur-sm

                transition-all
                duration-200

                group-hover:translate-y-0
                group-hover:opacity-100

                hover:bg-[#f2f3f8]
                hover:text-kudlz-primary

                md:block
              "
            >
              Quick View
            </button>
          )}
        </div>

        {/* =======================================================
            PRODUCT DETAILS
           ======================================================= */}

        <div
          className={`
            ${compact ? "px-2 pb-1.5 pt-2" : "px-3 pb-2 pt-3"}
          `}
        >
          {/* CATEGORY */}

          <span
            className="
              inline-block

              max-w-full

              truncate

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
            {product.categories?.[0]?.name || t("shop.list.collection", "Collection")}
          </span>

          {/* BRAND — search variant only */}

          {variant === "search" && brand && (
            <p className="mt-2 truncate text-[11.5px] font-medium text-[var(--kudlz-muted)]">
              {brand}
            </p>
          )}

          {tagLabels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {tagLabels.map((label) => (
                <span key={label} className="rounded-full border border-[#e3e4ed] px-2 py-1 text-[10px] font-semibold text-[#4e508d]">{label}</span>
              ))}
            </div>
          )}

          {/* TITLE */}

          <p
            className={`
              ${compact ? "mt-1" : variant === "search" ? "mt-0.5" : "mt-2"}

              line-clamp-2
              ${compact ? "min-h-[30px]" : "min-h-[36px]"}

              text-[12px]
              font-semibold
              leading-[18px]

              text-[#101264]

              sm:text-[13px]
            `}
          >
            {variant === "search" ? displayTitle(product.title, brand) : product.title}
          </p>

        </div>
      </Link>

      {/* =========================================================
          PRICE + ADD TO CART
         ========================================================= */}

      <div
        className={`
          mt-auto

          flex
          items-center
          justify-between
          gap-2

          border-t
          border-[#f2f3f8]

          ${compact ? "px-2 py-2" : "px-3 py-3"}
        `}
      >
        {/* PRICE */}

        {/*
          WRAPS RATHER THAN TRUNCATES.

          Price and struck-through MRP used to share one `truncate` line. In
          the two-column grid a phone shows, the column is ~145px wide and the
          quick-add button takes 32 of it, which left the pair about 100px —
          enough for the selling price and roughly half the MRP, so cards read
          "₹2288.00 ₹246…". Truncating a price is worse than not showing one:
          the clipped number is still legible enough to be believed.

          `flex-wrap` puts the MRP on a second line when the two do not fit and
          keeps them side by side when they do, so nothing is ever cut. The
          card's own height is set by the grid row, and this block is pinned to
          the bottom by `mt-auto`, so the extra line does not misalign the row.

          `gap-x-1.5` replaces the `mr-1.5` that used to sit on the MRP — a
          margin left over from when the MRP came first, which was putting the
          space on the wrong side of it.
        */}
        <span
          className={`
            flex
            min-w-0
            flex-wrap
            items-baseline
            gap-x-1.5

            text-[13px]
            font-bold

            text-kudlz-primary

            ${compact ? "text-[11px] sm:text-[12px]" : "sm:text-[14px]"}
          `}
        >
          <span>{price}</span>
          {formatProductMrp(product) && (
            <span className="text-[12px] font-medium text-[var(--kudlz-muted)] line-through">
              {formatProductMrp(product)}
            </span>
          )}
        </span>

        {/* QUICK ADD */}

        <button
          type="button"
          onClick={quickAdd}
          disabled={isAdding || !variantId}
          aria-label={t("shop.list.add-to-cart-label", "Add {name} to cart").replace("{name}", product.title)}
          className={`
            flex
            ${compact ? "h-7 w-7" : "h-8 w-8"}
            shrink-0
            items-center
            justify-center

            rounded-[9px]

            bg-kudlz-primary

            text-white

            shadow-[0_3px_8px_rgba(34,36,112,0.18)]

            transition-all

            hover:scale-105
            hover:bg-kudlz-dark

            active:scale-95

            disabled:cursor-not-allowed
            disabled:opacity-60
          `}
        >
          {isAdding ? (
            <Spinner
              className="
                h-3.5
                w-3.5

                text-white
              "
              label={t("shop.product.adding", "Adding to cart")}
            />
          ) : (
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
    {quickViewModal}
    </>
  )
}



