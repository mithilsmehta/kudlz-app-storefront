"use client"

// h1-check: expected 2 (the empty-cart and full-cart states are separate
// returns and never render together)

/**
 * ============================================================
 * KUDLZ — SHOPPING CART
 * ============================================================
 *
 * Two columns: the basket on the left with a cross-sell rail beneath it, and a
 * sticky Order Summary on the right carrying the coupon controls and the
 * totals. A three-step progress header sits above both.
 *
 * EXISTING BEHAVIOUR PRESERVED
 *
 * - CartContext for the cart, updateQuantity, removeItem and refreshCart
 * - the authentication-aware route into checkout
 * - the delivery-coupon hint
 * - ProductImage, and the empty and loading states
 *
 * WHAT IS NEW
 *
 * - Coupons are applied HERE as well as at checkout. Same three API calls the
 *   checkout page uses (getCoupons / applyCoupon / removeCoupon) and the same
 *   CouponSheet for "View all coupons", so the two screens cannot disagree
 *   about what is applied or what is available.
 * - "Save for later" moves a line to the wishlist and takes it out of the cart.
 * - A cross-sell rail from the recommendation engine.
 *
 * ── WHAT THE DESIGN SHOWS THAT THIS DELIBERATELY DOES NOT ──────────────────
 *
 * A struck-through "was" price on every line, an "In stock" badge, and an
 * "Earn 60 KUDLZ points on this order" line. None of the three has data behind
 * it:
 *
 *   - There is no compare-at price anywhere in the catalogue. A struck-through
 *     figure IS a price claim, so it is shown only where a real discount
 *     exists — when Medusa reports `discount_subtotal` on that line, which
 *     happens once a coupon applies.
 *   - Line items carry no inventory, and the catalogue's `metadata.inStock` is
 *     a demo flag rather than a live stock check. "In stock" would be a stock
 *     claim the store has not actually verified.
 *   - The loyalty summary exposes what a point is WORTH to redeem, not the rate
 *     at which an order earns them, so the number in that sentence cannot be
 *     computed here honestly.
 *
 * All three become renderable the moment there is real data; none of them is
 * worth inventing to match a mock.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import {
  ShoppingCart,
  Minus,
  Plus,
  ArrowRight,
  Shield,
  RefreshCw,
  Tag,
  X,
} from "@/components/icons"

import {
  CartItem,
  Coupon,
  applyCoupon,
  getCoupons,
  getDeliverySummary,
  getProductsByIds,
  maxOrderQuantity,
  removeCoupon,
  subscriptionOfLine,
  type DeliverySummary,
  type Product,
} from "@/lib/api"
import { isStockError, reportStockShortfall, stockLimitMessage } from "@/lib/stockLimits"
import { formatCurrency } from "@/lib/currency"
import { cartMrp, lineMrp } from "@/lib/cartMrp"
import { itemDiscountSubtotal } from "@/lib/gst"
import { getBrand } from "@/lib/productFacets"
import {
  getPopularProducts,
} from "@/lib/recommendations"
import { useCart } from "@/context/CartContext"
import { useAuth } from "@/context/AuthContext"
import { useWishlist } from "@/context/WishlistContext"
import { useCartTaxLocation } from "@/lib/useCartTaxLocation"
import { useDeliveryEta, formatEtaDate } from "@/lib/useDeliveryEta"

import CouponSheet from "@/components/CouponSheet"
import ProductCard from "@/components/ProductCard"
import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"
import { frequencyLabel } from "@/lib/subscriptions"

/**
 * The three-step header. Purely indicative on this page — step 1 is where the
 * shopper is, and the later steps are labels rather than links, because a cart
 * that has not been through checkout has no address or payment step to jump to.
 */
function CheckoutSteps() {
  const steps = ["Cart", "Address", "Payment"]

  return (
    <ol className="flex items-center gap-2 text-[14px]">
      {steps.map((label, index) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={
              index === 0
                ? "font-bold text-[var(--kudlz-orange)]"
                : "text-[#9d9ec0]"
            }
            aria-current={index === 0 ? "step" : undefined}
          >
            {index + 1}. {label}
          </span>

          {index < steps.length - 1 && (
            <span aria-hidden="true" className="text-[#d3d3e3]">
              —
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

export default function CartPage() {
  const t = usePageCopy("shop")
  const router = useRouter()

  const {
    cart,
    itemCount,
    isLoading,
    updateQuantity,
    removeItem,
    refreshCart,
  } = useCart()

  const { user, isLoading: authLoading } = useAuth()

  /**
   * Checkout is an account action: a guest is sent to sign in and brought back
   * to this cart (`next`, the param /login reads). Returns true when it
   * redirected. While the session is still being restored nothing happens, so
   * a signed-in shopper is never bounced to /login. Coupons work on guest carts.
   */
  const requireSignIn = (): boolean => {
    if (user) return false
    if (!authLoading) router.push("/login?next=%2Fcart")
    return true
  }

  const { add: addToWishlist } = useWishlist()

  /*
   * The store's delivery rule (free from the threshold in Admin › Pricing ›
   * Settings, the fee below it), re-read whenever the cart value changes.
   * Free delivery is automatic — Medusa prices the delivery option from the
   * cart value at checkout — so no coupon is involved.
   */
  const [deliveryRule, setDeliveryRule] = useState<DeliverySummary | null>(null)
  useEffect(() => {
    if (!cart?.id) return
    let active = true
    getDeliverySummary(cart.id).then((summary) => {
      if (active) setDeliveryRule(summary?.applies ? summary : null)
    })
    return () => {
      active = false
    }
  }, [cart?.id, cart?.item_total])

  /*
   * Gives the cart the delivery state from the pincode already in the header
   * widget, so Medusa can work out GST here rather than only at checkout. The
   * summary's CGST/SGST/IGST rows fill in as a result; nothing else on this
   * page depends on it. See lib/useCartTaxLocation.ts.
   */
  useCartTaxLocation(cart, refreshCart)

  /*
   * The delivery date, from the pincode the shopper last set. Shared with
   * checkout and the order confirmation through one hook, so all three screens
   * quote the same day — a cart promising Wednesday and a checkout promising
   * Friday tells the shopper the store does not know.
   */
  const deliveryEta = useDeliveryEta()

  const formatAmount = (amount: number) =>
    formatCurrency(amount, cart?.currency_code)

  /**
   * ==========================================================
   * BRANDS
   * ==========================================================
   *
   * Line items carry the product title but not its brand — brand lives in
   * product metadata, which Medusa does not copy onto the line. One request
   * fetches the cart's products by id and builds product_id -> brand.
   *
   * A cart with no brands resolved simply renders no brand lines; the fetch
   * failing is not an error worth showing anybody.
   *
   * The same request also gives each variant's stock (line items carry none),
   * so "+" can stop at the limit and say so. Sold-out products are kept for
   * that reason. Stock is read when the set of products changes, not on every
   * tap; if it moved in between, Medusa refuses the update and the line says
   * so all the same.
   */
  const [brands, setBrands] = useState<Record<string, string>>({})
  const [stockByVariant, setStockByVariant] = useState<Record<string, number>>({})
  const [lineNotices, setLineNotices] = useState<Record<string, string>>({})

  const productIds = (cart?.items ?? [])
    .map((item) => item.product_id)
    .filter((id): id is string => Boolean(id))

  /* Joined so the effect re-runs when the SET of products changes, not on
     every quantity tick — which would refetch on each + press. */
  const productIdKey = productIds.join(",")

  useEffect(() => {
    if (!productIdKey) {
      setBrands({})
      return
    }

    let live = true

    getProductsByIds(productIdKey.split(","), { includeUnavailable: true }).then((products) => {
      if (!live) return

      const next: Record<string, string> = {}
      const stock: Record<string, number> = {}
      for (const product of products) {
        const brand = getBrand(product)
        if (brand) next[product.id] = brand
        for (const variant of product.variants ?? []) {
          // maxOrderQuantity says whether stock is tracked; its floor of 1 is for steppers, not here.
          if (Number.isFinite(maxOrderQuantity(variant))) stock[variant.id] = Math.max(0, variant.inventory_quantity ?? 0)
        }
      }
      setBrands(next)
      setStockByVariant(stock)
    })

    return () => {
      live = false
    }
  }, [productIdKey])

  /**
   * ==========================================================
   * CROSS-SELL
   * ==========================================================
   *
   * "You may also like" recommends the store's popular products. Anything
   * already in the cart is filtered out: recommending something the shopper is
   * about to buy is noise.
   */
  const [alsoLike, setAlsoLike] = useState<Product[]>([])

  useEffect(() => {
    let live = true

    const load = async () => {
      const source = await getPopularProducts()
      if (!live) return

      const inCart = new Set(productIdKey.split(","))
      setAlsoLike(source.filter((p) => !inCart.has(p.id)).slice(0, 4))
    }

    void load()

    return () => {
      live = false
    }
  }, [productIdKey])

  /**
   * ==========================================================
   * COUPONS
   * ==========================================================
   *
   * The same endpoints the checkout page uses. `refreshCart` after every
   * change, because the discount is computed by Medusa on the cart — recomputing
   * it here would be a second opinion about money, and the two would drift.
   */
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [couponsLoading, setCouponsLoading] = useState(false)
  const [couponSheetOpen, setCouponSheetOpen] = useState(false)
  const [couponCode, setCouponCode] = useState("")
  const [couponBusy, setCouponBusy] = useState<string | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  /** A code the backend refused only because the cart has no customer yet. */
  const [signInCoupon, setSignInCoupon] = useState<string | null>(null)

  /** The code Medusa says is on the cart, which is the only authority on it. */
  const appliedCoupon =
    cart?.promotions?.find((p) => !p.is_automatic)?.code ?? null

  const loadCoupons = useCallback(async () => {
    setCouponsLoading(true)
    setCoupons(await getCoupons(cart?.id))
    setCouponsLoading(false)
  }, [cart?.id])

  const handleApply = async (code: string) => {
    const trimmed = code.trim()
    if (!trimmed || !cart?.id) return

    setCouponBusy(trimmed)
    setCouponError(null)
    setSignInCoupon(null)

    try {
      await applyCoupon(cart.id, trimmed)
      await refreshCart()
      setCouponCode("")
      setCouponSheetOpen(false)
    } catch (e: unknown) {
      const message = (e as Error)?.message
      setCouponError(message || "That code could not be applied to this cart.")
      // Matches the backend's once-per-customer refusal (apply-coupon route).
      if (!user && /sign in/i.test(message ?? "")) setSignInCoupon(trimmed)
    } finally {
      setCouponBusy(null)
    }
  }

  // Back from signing in for a coupon (?coupon=): apply it now the cart has a customer.
  useEffect(() => {
    if (!user || !cart?.id) return
    const code = new URLSearchParams(window.location.search).get("coupon")
    if (!code) return
    router.replace("/cart")
    handleApply(code)
  }, [user, cart?.id])

  const handleRemoveCoupon = async (code: string) => {
    if (!cart?.id) return

    setCouponBusy(code)
    setCouponError(null)

    try {
      await removeCoupon(cart.id, code)
      await refreshCart()
    } catch (e: unknown) {
      setCouponError((e as Error)?.message || "Could not remove that coupon.")
    } finally {
      setCouponBusy(null)
    }
  }

  /**
   * ==========================================================
   * TOTALS
   * ==========================================================
   *
   * EVERY FIGURE BELOW COMES FROM MEDUSA, not from arithmetic here. The cart is
   * the authority on what the order costs — it applies the promotion, works out
   * the tax and nets the discount off — and a second calculation in the browser
   * is a second answer waiting to disagree with the one the customer is
   * eventually charged.
   *
   * ── WHY GST IS ITEMISED, AND WHY THE SUBTOTAL IS TAX-EXCLUSIVE ───────────
   *
   * This column previously showed a tax-INCLUSIVE subtotal (`original_item_total`)
   * and then a Total, with the tax folded silently into both. The rows did not
   * reconcile on screen: a shopper adding up what they could see got one number
   * and the Total said another, with nothing on the page explaining the gap.
   *
   * Medusa reports each figure twice — every `*_total` is tax-inclusive and
   * every `*_subtotal` is tax-exclusive. Listing `item_total` as the subtotal
   * AND a GST row underneath would count the tax twice; listing `item_subtotal`
   * with no GST row leaves it out entirely. So the column now uses the
   * subtotals plus explicit GST rows, which is exactly what the checkout
   * summary does — the two screens now show the same arithmetic in the same
   * order, and the cart no longer surprises anybody at the next step.
   *
   *   Subtotal (tax-exclusive) − Discount + Delivery + GST + Platform fee = Total
   *
   * `buildGstRows` derives CGST/SGST (intra-state) or IGST (inter-state) from
   * the tax lines Medusa put on each item, splitting each line's own tax_total
   * by rate share rather than multiplying a base by a rate — see lib/gst.ts for
   * why that distinction matters once a promotion is involved.
   */
  /*
   * Same fallback chain the checkout summary uses, and for the same reason: a
   * cart old enough to predate these fields, or one the backend answers without
   * subtotals, then has no tax_lines either — so there are no GST rows to
   * double-count against, and a tax-inclusive figure here is still internally
   * consistent with the Total.
   */
  const itemsSubtotal =
    cart?.original_item_subtotal ??
    cart?.item_subtotal ??
    cart?.item_total ??
    cart?.subtotal ??
    0

  /*
   * Item-level discount only, deliberately NOT `cart.discount_total`, which
   * also contains any delivery discount. The Delivery row below is already net
   * of that, so using the combined figure here would subtract it twice.
   */
  const itemDiscountTotal = itemDiscountSubtotal(cart?.items)

  const shippingSubtotal = Math.max(
    0,
    (cart?.shipping_subtotal ?? cart?.shipping_total ?? 0) -
      (cart?.shipping_discount_total ?? 0),
  )

  /*
   * The catalogue MRP pair, or null when nothing in the cart was marked down.
   * See lib/cartMrp.ts for why this is not folded into the discount row.
   */
  const mrp = cartMrp(cart?.items)

  /* Before checkout picks a delivery method, the rule above says what it will cost. */
  const hasShippingMethod = Boolean(cart?.shipping_methods?.length)
  const estimatedDelivery =
    !hasShippingMethod && typeof deliveryRule?.delivery_fee_incl_gst === "number"
      ? deliveryRule.delivery_fee_incl_gst
      : null

  const cartTotal = (cart?.total ?? 0) + (estimatedDelivery ?? 0)

  /**
   * ==========================================================
   * CHECKOUT
   * ==========================================================
   *
   * A signed-in customer goes straight to checkout; everybody else signs in
   * first and is returned here (requireSignIn).
   */
  const goToCheckout = () => {
    if (!requireSignIn()) router.push("/checkout")
  }

  /**
   * ==========================================================
   * LOADING
   * ==========================================================
   */
  if (isLoading && !cart) {
    return (
      <main className="min-h-[520px] bg-[var(--kudlz-bg)]">
        <div className="flex flex-col items-center justify-center py-16">
          <Spinner
            className="h-8 w-8 text-[var(--kudlz-green)]"
            label="Loading cart"
          />
        </div>
      </main>
    )
  }

  /**
   * ==========================================================
   * EMPTY
   * ==========================================================
   */
  if (!cart?.items?.length) {
    return (
      <main className="min-h-[520px] bg-[var(--kudlz-bg)]">
        <div className="kudlz-container py-10">
          <div className="commerce-empty flex flex-col items-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-kudlz-surface">
              <ShoppingCart
                className="h-7 w-7 text-[#7c7daa]"
                aria-hidden="true"
              />
            </span>

            <h1 className="kudlz-heading mt-5 text-[25px] md:text-[30px]">
              {t("shop.cart.empty-title", "Your cart is empty")}
            </h1>

            <p className="mt-2 max-w-[390px] text-[14px] leading-5 text-[#7172a3]">
              {t("shop.cart.empty-line", "Looks like you haven't added anything yet. Explore food, treats, wellness and everyday essentials for your companion.")}
            </p>

            <Link href="/products" className="kudlz-button-accent mt-6">
              {t("shop.cart.start-shopping", "Start Shopping")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    )
  }

  /**
   * ==========================================================
   * ONE LINE
   * ==========================================================
   */
  const setLineNotice = (lineId: string, message: string | null) =>
    setLineNotices((prev) => {
      const next = { ...prev }
      if (message) next[lineId] = message
      else delete next[lineId]
      return next
    })

  /*
   * "+" on a line. Medusa checks stock per variant across the cart, so the
   * limit counts this variant's other lines too (one-time and Subscribe &
   * Save). At the limit the line says so and the backend hears a shopper
   * wanted more; if stock moved since it was read, Medusa's refusal does the
   * same with the backend's fresh figure.
   */
  const increaseLine = async (item: CartItem) => {
    const variantId = item.variant_id
    const others = (cart?.items ?? [])
      .filter((other) => other.id !== item.id && other.variant_id === variantId)
      .reduce((sum, other) => sum + other.quantity, 0)
    const wanted = others + item.quantity + 1
    const stock = variantId ? stockByVariant[variantId] : undefined

    if (variantId && stock !== undefined && wanted > stock) {
      setLineNotice(item.id, stockLimitMessage(stock))
      void reportStockShortfall(variantId, wanted, "cart")
      return
    }

    try {
      await updateQuantity(item.id, item.quantity + 1)
      setLineNotice(item.id, null)
    } catch (e) {
      if (variantId && isStockError(e)) {
        const available = await reportStockShortfall(variantId, wanted, "cart")
        if (available !== null) setStockByVariant((prev) => ({ ...prev, [variantId]: available }))
        setLineNotice(
          item.id,
          available !== null ? stockLimitMessage(available) : "Sorry, no more of this item is in stock right now.",
        )
      } else {
        setLineNotice(item.id, "Couldn't update the quantity. Please try again.")
      }
    }
  }

  const decreaseLine = async (item: CartItem) => {
    setLineNotice(item.id, null)
    if (item.quantity <= 1) {
      removeItem(item.id)
      return
    }
    try {
      await updateQuantity(item.id, item.quantity - 1)
    } catch {
      setLineNotice(item.id, "Couldn't update the quantity. Please try again.")
    }
  }

  const renderItem = (item: CartItem) => {
    const brand = item.product_id ? brands[item.product_id] : null

    /*
     * A struck-through price ONLY where a real, sourced figure sits above what
     * we are charging. There are two such figures and the line shows the higher
     * of them, because that is the price the shopper would otherwise have paid
     * for this product:
     *
     *   - the catalogue MRP from the product's own metadata, the same field and
     *     the same test the product page uses (lib/cartMrp.ts). This is what
     *     closes the gap that used to open between the product page's
     *     "₹650.00  16% off" and the cart's bare "₹546.00" — the saving was
     *     stated on one screen and silently dropped on the next;
     *   - a Subscribe & Save line's recorded pre-subscription price.
     *
     * Neither is derived from the other, so nothing here is a made-up "was"
     * price: a product with no MRP and no subscription shows one number.
     */
    const lineTotal = item.subtotal ?? item.unit_price * item.quantity
    /*
     * A Subscribe & Save line is priced at the subscribed price already, so its
     * saving is not in discount_subtotal. The undiscounted price it states is
     * the one the backend recorded on the line.
     */
    const subscription = subscriptionOfLine(item)
    const beforeTotal =
      subscription && subscription.original_unit_price > item.unit_price
        ? subscription.original_unit_price * item.quantity
        : lineTotal

    const mrp = lineMrp(item)

    /*
     * ── WHY THE COUPON IS NOT IN THIS FIGURE ──────────────────────────────
     *
     * The line shows the CATALOGUE price of the goods — MRP struck through,
     * the price we sell at beside it, and the percentage between those two.
     * A cart coupon is deliberately excluded, even though it does reduce what
     * this line finally costs.
     *
     * It was included at first, and it read wrongly. A ₹1,260 MRP product
     * selling at ₹1,171 with a 25% cart coupon showed "₹878.25 / ₹1,260.00 /
     * 30% off" — every number true, yet it claimed a 30% markdown on a product
     * marked down 7%, and the ₹878.25 matched nothing in the summary beside it,
     * because the Subtotal there is ₹1,171 with the coupon taken off further
     * down its own column.
     *
     * Excluding it, the line and the Subtotal agree, the badge states the
     * product's own markdown, and the coupon is shown once — in the summary,
     * where it is actually subtracted.
     */
    const netTotal = lineTotal
    const listTotal = Math.max(beforeTotal, mrp?.mrpTotal ?? 0)
    const hasDiscount = listTotal > netTotal + 0.001
    const linePercentOff = hasDiscount
      ? Math.round(((listTotal - netTotal) / listTotal) * 100)
      : 0

    return (
      <li
        key={item.id}
        className="flex gap-4 border-b border-[#f2f3f8] py-5 first:pt-0 last:border-b-0"
      >
        {/* ---------- IMAGE ---------- */}

        <Link
          href={
            item.product_handle
              ? `/product/${item.product_handle}`
              : "/products"
          }
          className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[12px] bg-[#f2f3f8]"
        >
          <ProductImage
            src={item.thumbnail}
            alt={item.product_title || item.title}
            sizes="84px"
            iconClassName="h-6 w-6"
          />
        </Link>

        {/* ---------- DETAIL ---------- */}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Price wraps under the title on narrow phones, not past the edge (QA BUG-014). */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              {brand && (
                <p className="truncate text-[13px] text-[#8283ae]">{brand}</p>
              )}

              <Link
                href={
                  item.product_handle
                    ? `/product/${item.product_handle}`
                    : "/products"
                }
                className="mt-0.5 block text-[15.5px] font-bold leading-5 text-kudlz-primary transition-colors hover:text-[var(--kudlz-orange)]"
              >
                {item.product_title || item.title}
              </Link>

              {/*
                The variant, when it says something. Medusa names a
                single-variant product's only variant "Default Variant", which
                tells a shopper nothing and is worse than a blank line.
              */}
              {item.variant_title &&
                !/^default( variant)?$/i.test(item.variant_title) && (
                  <p className="mt-0.5 text-[13.5px] text-[#8283ae]">
                    {item.variant_title}
                  </p>
                )}

              {subscription && (
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-kudlz-coral-light px-2.5 py-0.5 text-[12.5px] font-bold text-kudlz-coral-ink">
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Subscribe &amp; Save · {frequencyLabel(subscription.frequency_days)} · {subscription.discount_percent}% off
                </p>
              )}

              {deliveryEta && (
                <p className="mt-1 text-[13.5px] font-semibold text-[#4f508d]">
                  Delivers {formatEtaDate(deliveryEta)}
                </p>
              )}
            </div>

            {/* ---------- PRICE ---------- */}

            <div className="shrink-0 sm:text-right">
              <p className="text-[16px] font-bold text-kudlz-primary">
                {formatAmount(netTotal)}
              </p>

              {hasDiscount && (
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 sm:justify-end">
                  <span className="text-[13.5px] text-[#9d9ec0] line-through">
                    {formatAmount(listTotal)}
                  </span>
                  {linePercentOff > 0 && (
                    <span className="text-[13px] font-bold text-[#4b4c8b]">
                      {linePercentOff}% off
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          {/* ---------- QUANTITY AND ACTIONS ---------- */}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center rounded-[9px] border border-[var(--kudlz-border)]">
              <button
                type="button"
                onClick={() => void decreaseLine(item)}
                aria-label={`Decrease quantity of ${item.product_title || item.title}`}
                className="flex h-8 w-8 items-center justify-center text-[#454787] transition-colors hover:bg-[#f2f3f8] disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <span className="min-w-[32px] text-center text-[14px] font-bold text-kudlz-primary">
                {item.quantity}
              </span>

              <button
                type="button"
                onClick={() => void increaseLine(item)}
                aria-label={`Increase quantity of ${item.product_title || item.title}`}
                className="flex h-8 w-8 items-center justify-center text-[#454787] transition-colors hover:bg-[#f2f3f8]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="min-h-6 py-1 text-[13.5px] text-[#7172a3] underline underline-offset-2 transition-colors hover:text-[#b4482f]"
            >
              Remove
            </button>

            {/*
              Save for later moves the line into the wishlist and out of the
              cart — the wishlist is per-browser, so this is a real move rather
              than a promise to remember it on another device.
            */}
            {item.product_id && (
              <button
                type="button"
                onClick={() => {
                  addToWishlist(item.product_id!)
                  void removeItem(item.id)
                }}
                className="min-h-6 py-1 text-[13.5px] text-[#7172a3] underline underline-offset-2 transition-colors hover:text-[var(--kudlz-orange)]"
              >
                Save for later
              </button>
            )}
          </div>

          {lineNotices[item.id] && (
            <p className="mt-2 text-[13.5px] font-medium text-kudlz-danger" role="status">
              {lineNotices[item.id]}
            </p>
          )}
        </div>
      </li>
    )
  }

  /**
   * ==========================================================
   * ORDER SUMMARY
   * ==========================================================
   */
  const summary = (
    <section className="commerce-summary rounded-[18px] border border-[var(--kudlz-border)] bg-white p-5">
      <h2 className="kudlz-heading text-[18px]">Order Summary</h2>

      {/* ---------- COUPON ---------- */}

      {appliedCoupon ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-[12px] border border-[#d6d6e4] bg-[#f2f3f8] px-3.5 py-3">
          <Tag className="h-4 w-4 shrink-0 text-[#4f508d]" aria-hidden="true" />

          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-[#414384]">
            {appliedCoupon} applied
          </span>

          <button
            type="button"
            onClick={() => handleRemoveCoupon(appliedCoupon)}
            disabled={couponBusy === appliedCoupon}
            aria-label={`Remove coupon ${appliedCoupon}`}
            className="shrink-0 rounded-md p-1 text-[#7576a5] transition-colors hover:bg-white hover:text-[#b4482f] disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void handleApply(couponCode)
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Enter coupon code"
            aria-label="Coupon code"
            className="h-11 min-w-0 flex-1 rounded-[10px] border border-[var(--kudlz-border)] bg-white px-3.5 text-[14px] text-kudlz-primary outline-none transition-colors placeholder:text-[#9d9ec0] focus:border-[var(--kudlz-coral)]"
          />

          <button
            type="submit"
            disabled={!couponCode.trim() || couponBusy !== null}
            className="h-11 shrink-0 rounded-[10px] border border-[var(--kudlz-coral)] px-5 text-[14px] font-bold text-[var(--kudlz-orange)] transition-colors hover:bg-kudlz-coral-light disabled:opacity-40"
          >
            Apply
          </button>
        </form>
      )}

      {couponError && (
        <p className="mt-2 text-[13px] text-[#b4482f]">{couponError}</p>
      )}

      {signInCoupon && !user && (
        <Link
          href={`/login?next=${encodeURIComponent(`/cart?coupon=${encodeURIComponent(signInCoupon)}`)}`}
          className="mt-1 inline-block text-[13px] font-bold text-kudlz-primary underline"
        >
          Sign in to apply {signInCoupon}
        </Link>
      )}

      <button
        type="button"
        onClick={() => {
          setCouponSheetOpen(true)
          void loadCoupons()
        }}
        className="mt-1.5 min-h-6 py-1 text-[13.5px] font-semibold text-[var(--kudlz-orange)] transition-opacity hover:opacity-75"
      >
        View all coupons
      </button>

      {/* ---------- FIGURES ---------- */}

      <dl className="mt-5 space-y-3 border-t border-[#f2f3f8] pt-5">
        {/* ---------- MRP ----------

            The catalogue markdown, stated separately from the promotion
            discount below and placed above the Subtotal, where the three rows
            close onto each other exactly:

              Total MRP − MRP discount = Subtotal

            Kept apart from Discount on purpose. The MRP markdown is already
            baked into the price Medusa charges — nothing is deducted for it
            anywhere in this column — whereas the promotion below really is
            subtracted. Merging them into one "you saved" row would show a
            saving twice and leave the arithmetic short. See lib/cartMrp.ts.

            Both rows are absent when no line in the cart carries an MRP, so a
            catalogue without one shows the column exactly as it was.
        */}
        {mrp && (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[14px] text-[#7374a4]">
                Total MRP ({itemCount} {itemCount === 1 ? "item" : "items"})
              </dt>
              <dd className="text-[14px] font-semibold text-kudlz-primary">
                {formatAmount(mrp.mrpTotal)}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[14px] text-[#7374a4]">
                MRP discount
                <span className="text-[#9d9ec0]"> ({mrp.percentOff}% off)</span>
              </dt>
              <dd className="text-[14px] font-semibold text-[#4f508d]">
                −{formatAmount(mrp.savings)}
              </dd>
            </div>
          </>
        )}

        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[14px] text-[#7374a4]">
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
            {/*
              Spelled out, because this is the row that was confusing: it is the
              goods before tax, and the GST rows below are what close the gap
              between it and the Total.
            */}
            <span className="text-[#9d9ec0]"> incl. GST</span>
          </dt>
          <dd className="text-[14px] font-semibold text-kudlz-primary">
            {formatAmount(itemsSubtotal + (cart?.item_tax_total ?? 0))}
          </dd>
        </div>

        {itemDiscountTotal > 0.001 && (
          <div className="flex items-baseline justify-between gap-4">
            {/* Labelled "Coupon discount" rather than "Discount" now that an
                MRP discount can sit two rows above it — two rows both called
                Discount invite exactly the double-counting the comment above
                is there to prevent. */}
            <dt className="text-[14px] text-[#7374a4]">Coupon discount</dt>
            <dd className="text-[14px] font-semibold text-[#4f508d]">
              −{formatAmount(itemDiscountTotal)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[14px] text-[#7374a4]">Delivery</dt>
          <dd className="text-[14px] font-semibold text-kudlz-primary">
            {/*
              The charged amount once checkout has put a delivery method on
              the cart; before that, the store's own rule for this cart value
              (the same one checkout charges). Only if that cannot be read does
              it fall back to "Calculated at checkout" — never a guessed ₹0.
            */}
            {hasShippingMethod
              ? shippingSubtotal > 0.001
                ? formatAmount(shippingSubtotal)
                : "FREE"
              : estimatedDelivery !== null
                ? estimatedDelivery > 0.001
                  ? formatAmount(estimatedDelivery)
                  : "FREE"
                : "Calculated at checkout"}
          </dd>
        </div>

        {/* Per order, no GST, never discounted; already inside the Total. */}
        {(cart?.platform_fee ?? 0) > 0 && (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[14px] text-[#7374a4]">Platform fee</dt>
            <dd className="text-[14px] font-semibold text-kudlz-primary">
              {formatAmount(cart?.platform_fee ?? 0)}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-[#f2f3f8] pt-4">
        <span className="text-[16px] font-bold text-kudlz-primary">Total</span>
        <span className="kudlz-heading text-[22px]">
          {formatAmount(cartTotal)}
        </span>
      </div>

      <button
        type="button"
        onClick={goToCheckout}
        className="design-primary kudlz-button-accent mt-5 h-[50px] w-full text-[16px]"
      >
        Proceed to Checkout
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] text-[#8283ae]">
        <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Secure checkout
      </p>

      {/* Free delivery is automatic above the threshold; say how far off it is. */}
      {deliveryRule && typeof deliveryRule.amount_to_free_delivery === "number" && (
        <p className="mt-3 rounded-[10px] bg-kudlz-coral-light px-3.5 py-2.5 text-[12.5px] leading-4 text-[#5f6097]">
          {deliveryRule.amount_to_free_delivery > 0.001 ? (
            <>
              Add <span className="font-bold">{formatAmount(deliveryRule.amount_to_free_delivery)}</span> more
              for free delivery on orders above {formatAmount(deliveryRule.free_delivery_threshold ?? 0)}.
            </>
          ) : (
            <>Your order gets free delivery.</>
          )}
        </p>
      )}
    </section>
  )

  /**
   * ==========================================================
   * PAGE
   * ==========================================================
   */
  return (
    <main className="bg-[var(--kudlz-bg)]">
      <div className="commerce-steps border-b border-[var(--kudlz-border)] bg-white">
        <div className="kudlz-container py-3.5">
          <CheckoutSteps />
        </div>
      </div>

      <div className="kudlz-container py-8 md:py-10">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
          {/* ---------- BASKET ---------- */}

          <div className="min-w-0">
            <h1 className="kudlz-heading text-[26px] md:text-[30px]">
              Your Cart{" "}
              <span className="text-[16px] font-medium text-[#8283ae] md:text-[18px]">
                ({itemCount} {itemCount === 1 ? "item" : "items"})
              </span>
            </h1>

            <ul className="commerce-items mt-5 px-5 pt-5">{cart.items.map(renderItem)}</ul>

            {/* ---------- CROSS-SELL ---------- */}

            {alsoLike.length > 0 && (
              <section className="mt-10">
                <h2 className="kudlz-heading text-[18px] md:text-[20px]">
                  You may also like
                </h2>

                <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                  {alsoLike.map((product) => (
                    <li key={product.id} className="min-w-0">
                      <ProductCard product={product} variant="reference" />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* ---------- SUMMARY ---------- */}

          <aside className="lg:sticky lg:top-[180px]">{summary}</aside>
        </div>
      </div>

      {/* ==================================================
          ALL COUPONS
         ==================================================

         The same sheet the checkout page opens, given the same
         handlers — so a coupon applied here behaves exactly as
         one applied there.
      */}

      <CouponSheet
        open={couponSheetOpen}
        coupons={coupons}
        isLoading={couponsLoading}
        currencyCode={cart?.currency_code}
        busyCode={couponBusy}
        onApply={handleApply}
        onRemove={handleRemoveCoupon}
        onClose={() => setCouponSheetOpen(false)}
      />
    </main>
  )
}

