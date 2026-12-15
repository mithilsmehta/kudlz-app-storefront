"use client"

// h1-check: expected 2 (the main checkout screen and the order-confirmed
// screen are separate returns and never render together)

/**
 * Checkout — port of apps/mobile-ios/app/checkout.tsx.
 *
 * Two-step flow (address, then shipping + payment + coupon), then a success
 * screen. Two behaviors are worth calling out, both carried over from the app:
 *
 *   - Totals are always read off the cart, never computed locally. The backend
 *     recalculates on every coupon change, so what's displayed is what's charged.
 *   - Applying a coupon attaches the selected shipping method FIRST. A
 *     free-delivery promotion can only discount shipping that already exists on
 *     the cart, so the order matters.
 *
 * The coupon calls go through the backend's own /apply-coupon route rather than
 * Medusa's promotions endpoint, because that is where the minimum-order-value
 * rule is enforced.
 *
 * Loyalty points work the same way and for the same reason: the switch has no
 * amount box, and how many points an order can absorb is decided by
 * /store/carts/:id/loyalty, never here. Whether the switch reads as on is taken
 * from the cart's own credit lines rather than from local state, so it can
 * never claim points are applied when the cart says otherwise.
 *
 * WALLET MONEY, AND THE TWO THINGS IT CHANGES ABOUT THIS PAGE
 * -----------------------------------------------------------
 * The wallet is a third toggle and follows the same rules — no amount box, the
 * backend decides the cap, the cart decides whether it reads as on. Two
 * consequences are not obvious and are the reason this page is more than one
 * more switch:
 *
 * 1. AN ORDER CAN NEED NO PAYMENT. A sufficient balance drives `cart.total` to
 *    zero, and Medusa then completes the cart with NO payment session at all
 *    (`validateCartPaymentsStep` returns early when credit lines cover the
 *    total). So when the total reaches zero this page must skip the provider
 *    selection, skip `initiatePaymentSession`, skip the Razorpay modal, and go
 *    straight to `completeCart`. Opening Razorpay for ₹0 would fail; requiring a
 *    provider would block an order that needs none. See `paymentNeeded`.
 *
 * 2. POINTS AND WALLET BOTH WRITE CREDIT LINES, so `cart.credit_line_total` is
 *    their SUM and can no longer be read as "points applied". Each is now read
 *    off `cart.credit_lines` by its `reference`. Getting this wrong shows the
 *    customer one saving twice and a column that does not add up.
 *
 * Rebuilding them is always POINTS FIRST — see `resyncCartCredits`.
 */

import Link from "next/link"
import { realEmail } from "@/lib/placeholderEmail"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  MapPin,
  Truck,
  CreditCard,
  Plus,
  CheckCircle,
  Edit2,
  ArrowRight,
  Tag,
  ChevronRight,
  Shield,
  Sparkles,
  Package,
  RefreshCw,
  Smartphone,
  Wallet as WalletIcon,
  Landmark,
} from "@/components/icons"
import {
  Address,
  Coupon,
  LoyaltySummary,
  Order,
  OrderLoyalty,
  OrderWallet,
  WalletSummary,
  ShippingOption,
  addShippingMethod,
  applyCoupon,
  applyLoyaltyPoints,
  applyWallet,
  cancelWalletPayment,
  completeCart,
  createCustomerAddress,
  updateCustomerAddress,
  createSubscriptionPaymentSession,
  getSubscriptionMandatePreview,
  subscriptionOfLine,
  getCustomerAddresses,
  getCoupons,
  getLoyaltySummary,
  getOrderLoyalty,
  getOrderWallet,
  getWalletSummary,
  getShippingOptions,
  getPaymentProviders,
  getServiceability,
  type ServiceabilityResult,
  initiatePaymentSession,
  removeCoupon,
  payWithWallet,
  removeLoyaltyPoints,
  removeWallet,
  updateCartAddress,
  setStoredDeliveryLocation,
  DELIVERY_LOCATION_EVENT,
  updateCartGstInvoice,
  updateCartWhatsappOptIn,
} from "@/lib/api"
import TrustStrip from "@/components/TrustStrip"
import { formatCurrency } from "@/lib/currency"
import GstInvoiceField, {
  type GstInvoiceDetails,
} from "@/components/GstInvoiceField"
import { cartMrp, lineMrp } from "@/lib/cartMrp"
import { buildGstRows, itemDiscountSubtotal } from "@/lib/gst"

import { formatOrderReference } from "@/lib/order-reference"
import { useDeliveryEta, formatEtaDate } from "@/lib/useDeliveryEta"
import { openRazorpayCheckout, type RazorpayHandshake } from "@/lib/razorpay"
import { estimatedNextOrderDate, formatIstNumericDate, paymentMethodLabel, frequencyLabel, frequencyPeriod } from "@/lib/subscriptions"

import { trackEvent } from "@/lib/recommendations"

import { useCart } from "@/context/CartContext"
import { useRequireAuth } from "@/lib/useRequireAuth"
import AddressForm, {
  AddressFormValues,
  addressToForm,
  emptyAddressForm,
} from "@/components/AddressForm"
import { fieldClass } from "@/components/FormField"
import CouponSheet from "@/components/CouponSheet"
import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"

/*
 * How the confirmation screen waits for the points ledger. Three attempts a
 * second apart covers the normal case (the subscriber lands well inside that)
 * without polling indefinitely if the event bus dropped the event.
 */
const ORDER_LOYALTY_RETRY_MS = 1000
const ORDER_LOYALTY_MAX_ATTEMPTS = 3

export default function CheckoutPage() {
  const router = useRouter()
  const { cart, refreshCart, resetCart, isLoading: cartLoading } = useCart()
  const { user, isReady } = useRequireAuth()

  const [step, setStep] = useState<1 | 2 | 3>(1)

  // Saved addresses — pick a saved one, or add a new one inline.
  const [addresses, setAddresses] = useState<Address[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  )
  const [showAddressForm, setShowAddressForm] = useState(false)
  // The saved address the form is editing, or null when it is adding a new one.
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [loadingAddresses, setLoadingAddresses] = useState(true)
  const [form, setForm] = useState<AddressFormValues>(emptyAddressForm)
  /*
   * The billing address, which the tax invoice is "Billed to". The delivery
   * address unless the shopper unticks "same as delivery" and picks another of
   * their saved addresses (or adds one). Sent with the delivery address, so the
   * order always carries both.
   */
  const [billingSame, setBillingSame] = useState(true)
  const [billingAddressId, setBillingAddressId] = useState<string | null>(null)
  /** Which address the open form is for: the delivery list or the billing list. */
  const [formFor, setFormFor] = useState<"delivery" | "billing">("delivery")

  // Shipping & payment
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(
    null,
  )
  const [isLoading, setIsLoading] = useState(false)
  /*
   * There is no expanded/collapsed state for delivery any more: the store
   * offers one shipping method, so step 2 states it rather than asking. See the
   * Delivery Option block in the markup below.
   */
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null)

  // Nothing to check out: back to the cart (QA KQA-01). Not after an order is
  // placed, which empties the cart while the confirmation is on screen.
  const cartEmpty = !cart?.items?.length
  useEffect(() => {
    if (!cartLoading && !placedOrder && cartEmpty) router.replace("/cart")
  }, [cartLoading, placedOrder, cartEmpty, router])
  const [error, setError] = useState<string | null>(null)

  /*
   * Payment providers come from the backend rather than being hardcoded, so the
   * Razorpay id (pp_razorpay_razorpay) never has to be duplicated here and the
   * option simply disappears if the backend has no credentials configured.
   */
  const [providers, setProviders] = useState<string[]>([])
  /*
   * Whether the provider lookup has come back at all.
   *
   * Without this an empty `providers` is ambiguous — it is both the initial
   * state and the settled "this store has no usable payment method" answer, and
   * the UI rendered a spinner for both. A store with no Razorpay credentials
   * therefore showed "Loading payment methods…" forever, which reads as a
   * hung page rather than as the configuration problem it is.
   */
  const [providersLoaded, setProvidersLoaded] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null)
  /*
   * Which Razorpay tab the customer picked on this page — Card, UPI,
   * Netbanking or Wallet. There is still only one registered provider
   * (`selectedProvider`); this just narrows which tab Checkout opens to,
   * instead of leaving every enabled method for the customer to pick among
   * inside Razorpay's own modal. See `methodFilter` on openRazorpayCheckout.
   */
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<
    "card" | "upi" | "netbanking" | "wallet"
  >("upi")

  // Coupon
  const [couponCode, setCouponCode] = useState("")
  const [couponError, setCouponError] = useState<string | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [couponsLoading, setCouponsLoading] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  /** Which code the sheet is currently working on, so only that row spins. */
  const [busyCode, setBusyCode] = useState<string | null>(null)

  /*
   * Loyalty points.
   *
   * Only the BALANCE is held in state. Whether points are currently applied is
   * read off the cart (see loyaltyApplied below) rather than tracked here — the
   * cart is what determines the amount charged, and a local flag would be free
   * to drift out of step with it after a failed call or a reload.
   */
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null)
  /*
   * Points earned on the order just placed, for the confirmation screen.
   * Separate from `loyalty` above because that one is about the cart and is
   * cleared with it; this is about an order that already exists.
   */
  const [earnedOnOrder, setEarnedOnOrder] = useState<OrderLoyalty | null>(null)
  const [loyaltyBusy, setLoyaltyBusy] = useState(false)
  const [loyaltyError, setLoyaltyError] = useState<string | null>(null)

  /*
   * Wallet money. Held exactly like loyalty above, and for the same reason:
   * only the BALANCE lives in state, while whether it is applied is read off
   * the cart's credit lines. A local flag would be free to drift out of step
   * with the cart after a failed call or a reload, and on a money screen a
   * toggle that says "on" over a total that says otherwise is the worst
   * possible bug.
   */
  const [wallet, setWallet] = useState<WalletSummary | null>(null)
  /** Wallet spent on the order just placed, for the confirmation screen. */
  const [walletOnOrder, setWalletOnOrder] = useState<OrderWallet | null>(null)
  const [walletBusy, setWalletBusy] = useState(false)
  const [walletError, setWalletError] = useState<string | null>(null)

  /*
   * Only promotions the customer entered themselves count as "the coupon".
   * Medusa also puts automatic promotions in cart.promotions; treating one of
   * those as the customer's coupon renders a Remove button that cannot work,
   * because Medusa re-applies automatic promotions immediately.
   */
  const customerPromotions = (cart?.promotions ?? []).filter(
    (p) => p?.code && !p.is_automatic,
  )
  const autoPromotions = (cart?.promotions ?? []).filter(
    (p) => p?.code && p.is_automatic,
  )
  const appliedCoupon = customerPromotions[0]?.code || null
  /*
   * PRE-TAX figures throughout the summary, because GST is now shown on its own
   * rows below. Medusa's `*_total` fields are tax-INCLUSIVE — item_total on a
   * 899 cart at 18% reads 1060.82 — so listing those AND a GST row counts the
   * tax twice and the column visibly fails to add up. The `*_subtotal` fields
   * are the tax-exclusive ones.
   *
   * Each falls back to its tax-inclusive sibling: a cart from before this change,
   * or one the backend answers without subtotals, then has no tax_lines either,
   * so there are no GST rows to double-count against.
   */
  const itemSubtotal =
    cart?.item_subtotal ?? cart?.item_total ?? cart?.subtotal ?? 0
  /*
   * Net of any shipping saving. A free-delivery coupon leaves shipping_subtotal
   * at its full price and books the saving in shipping_discount_total, and the
   * Discount row below is item-level only — so without this subtraction the
   * column is short by the delivery charge on exactly the carts where a customer
   * is looking hardest at the arithmetic.
   */
  const shippingSubtotal = Math.max(
    0,
    (cart?.shipping_subtotal ?? cart?.shipping_total ?? 0) -
      (cart?.shipping_discount_total ?? 0),
  )
  const discountTotal = cart?.discount_total ?? 0
  const cartTotal = cart?.total ?? 0
  /** The platform fee, already inside `cartTotal`; its own row (see separatePlatformFee). */
  const platformFee = cart?.platform_fee ?? 0

  /*
   * Points and wallet money applied to this cart, in rupees, TOLD APART BY
   * REFERENCE.
   *
   * Both features write Medusa credit lines, so `cart.credit_line_total` is
   * their sum and cannot be read as either one. Each amount here is summed from
   * `cart.credit_lines` filtered on the reference its backend route writes —
   * "loyalty" and "wallet". Reading the combined total as one of them would show
   * the customer the other's saving twice and leave the summary column visibly
   * wrong.
   *
   * Both are ALREADY subtracted from `total` by Medusa, so the summary shows
   * each as its own negative row; omitting a row would leave the column short by
   * exactly that amount, which reads as a pricing bug rather than as a saving.
   */
  const creditLines = cart?.credit_lines ?? []
  const sumCredit = (reference: string) =>
    creditLines
      .filter((line) => line?.reference === reference)
      .reduce((total, line) => total + Number(line?.amount ?? 0), 0)

  const loyaltyAmount = sumCredit("loyalty")
  const loyaltyApplied = loyaltyAmount > 0
  const loyaltyPointsUsed = loyalty
    ? Math.round(loyaltyAmount / (loyalty.point_value || 1))
    : 0

  const walletCreditAmount = sumCredit("wallet")

  /*
   * The wallet pays a cart one of TWO ways, and the summary renders them
   * differently, so both are detected here.
   *
   *   CREDIT LINE  — the wallet covers part of the order. Medusa has already
   *                  subtracted it from `total`, so it shows as a deduction.
   *   PAYMENT      — the wallet covers all of it, as a real
   *                  `pp_wallet_wallet` payment. The credit line is gone and
   *                  `total` is the full figure, so it shows as a payment
   *                  AGAINST that total, not off it.
   *
   * Which applies is read off the CART rather than kept in state, so it
   * survives a reload — a stale local flag would show the wallet as off while a
   * reservation and a session were still live. See the note on
   * `payment_collection` in lib/api.ts.
   *
   * The two are mutually exclusive by construction: the wallet-payment route
   * strips the credit line before creating the session, and Medusa deletes the
   * session when any other one is created.
   */
  const walletSession = (cart?.payment_collection?.payment_sessions ?? []).find(
    (session) => session?.provider_id === "pp_wallet_wallet",
  )

  const walletPaymentAmount = walletSession ? (cart?.total ?? 0) : 0

  const walletApplied = walletCreditAmount > 0 || Boolean(walletSession)

  /** Rupees the wallet is covering, whichever way it is doing it. */
  const walletAmount = walletCreditAmount || walletPaymentAmount

  /** True when the wallet is settling the whole order as a payment. */
  const walletPaysInFull = Boolean(walletSession)

  /*
   * Whether this order still needs paying for.
   *
   * FALSE when credit lines cover the whole cart, which the wallet can now do
   * on its own. Medusa completes such a cart with no payment session at all, so
   * this flag gates the provider selection, the payment session and the Razorpay
   * modal together — see the note at the top of this file.
   *
   * Compared with a small epsilon rather than `> 0` because `total` is a decimal
   * that has been through arithmetic on both sides; a residue of a hundredth of
   * a paisa must not be the reason a fully covered order demands a payment
   * method it cannot use.
   */
  const paymentNeeded = cartTotal > 0.001 && !walletPaysInFull

  /*
   * Subscribe & Save.
   *
   * A cart with subscription lines is paid through a Razorpay session that also
   * registers the customer's auto-pay mandate, so it needs: a UPI Autopay or
   * card choice (Razorpay fixes the method on the order), explicit consent
   * naming the maximum per-order debit, and a real Razorpay payment — a
   * wallet-only order would leave nothing to renew against. All the lines share
   * one plan, so the first line's plan is the cart's.
   */
  const subscriptionPlan = useMemo(() => {
    for (const item of cart?.items ?? []) {
      const plan = subscriptionOfLine(item)
      if (plan) return plan
    }
    return null
  }, [cart?.items])
  const hasSubscription = Boolean(subscriptionPlan)
  const [autopayMethod, setAutopayMethod] = useState<"upi" | "card">("upi")
  const [autopayConsent, setAutopayConsent] = useState(false)
  /*
   * Ticked by default (product decision); the shopper can untick it. The cart
   * only carries the opt-in once it is written, so the default is saved as soon
   * as the cart exists (see the effect below) and any change is saved again.
   * See lib/api.ts's updateCartWhatsappOptIn for why this lives on the cart.
   */
  const [whatsappOptIn, setWhatsappOptIn] = useState(true)
  const whatsappDefaultSavedFor = useRef<string | null>(null)
  const [mandatePreview, setMandatePreview] = useState<{ max_amount: number | null; within_limit: boolean } | null>(null)

  /*
   * The ceiling the mandate will carry, fetched before paying so the consent
   * text can state it. Re-read whenever what renewals will cost could have
   * changed (items, shipping), and consent is asked for again if it moved.
   */
  useEffect(() => {
    if (!hasSubscription || !cart?.id || step !== 2) return
    let live = true
    getSubscriptionMandatePreview(cart.id)
      .then((preview) => {
        if (!live) return
        setMandatePreview((previous) => {
          if (previous && previous.max_amount !== preview.max_amount) setAutopayConsent(false)
          return { max_amount: preview.max_amount, within_limit: preview.within_limit }
        })
      })
      .catch(() => live && setMandatePreview(null))
    return () => {
      live = false
    }
  }, [hasSubscription, cart?.id, cart?.total, cart?.shipping_methods?.length, step])

  /*
   * Why a subscription cart cannot be placed as it stands. The hard reasons are
   * shown in the payment section as soon as they apply; missing consent only
   * blocks at the button, since the checkbox is right there.
   */
  const subscriptionHardBlocker = !hasSubscription
    ? null
    : !paymentNeeded
      ? "Orders with Subscribe & Save items can't be paid fully from your wallet or points: the first payment sets up UPI Autopay or card auto-pay for future deliveries. Use less wallet balance so part of the order is paid by UPI or card."
      : mandatePreview && !mandatePreview.within_limit
        ? "Each Subscribe & Save delivery in this cart would cost more than the auto-pay limit. Reduce the subscription quantity, or buy some items as one-time purchases."
        : null
  const subscriptionBlocker =
    subscriptionHardBlocker ??
    (hasSubscription && !autopayConsent
      ? "Please confirm the auto-pay authorization to place a Subscribe & Save order."
      : null)

  /*
   * What the points are worth on THIS order, not what the whole balance is
   * worth. A customer with 5,000 points on an ₹800 order can only spend ₹799 of
   * them, and promising "worth up to ₹5,000 on this order" would be a promise
   * the backend then refuses to keep.
   *
   * `min_payable` comes down with the balance rather than being hardcoded here,
   * so the rupee that must stay payable is decided in one place.
   */
  const loyaltyWorthOnThisOrder = loyalty
    ? Math.max(
        0,
        Math.min(loyalty.available_value, cartTotal - loyalty.min_payable),
      )
    : 0

  /*
   * What the wallet can take off THIS order, not what the balance is.
   *
   * Same reasoning as the points figure above: a ₹5,000 balance on an ₹800
   * order can only pay ₹800 of it, and offering the balance would be offering
   * something the backend then declines to do. `cartTotal` is post-credit-line,
   * so when points are already on the cart this is correctly the remainder.
   *
   * Unlike points there is no floor to subtract — `min_payable_paise` is 0, so a
   * big enough balance covers the lot. It is still read from the backend rather
   * than assumed, so raising the floor there takes effect here without a
   * redeploy.
   */
  const walletWorthOnThisOrder = wallet
    ? Math.max(
        0,
        Math.min(wallet.available, cartTotal - wallet.min_payable_paise / 100),
      )
    : 0

  /** True when the balance alone would clear the remaining total. */
  const walletCoversOrder =
    Boolean(wallet) && walletWorthOnThisOrder >= cartTotal - 0.001

  /**
   * The summary has to add up on screen: Items - Discount + Delivery = Total.
   *
   * `item_total` is Medusa's POST-promotion figure, so listing it as "Items" and
   * then subtracting a Discount row below reported the same saving twice and left
   * the arithmetic visibly broken. A GBP/INR 899 cart with 25% off rendered
   * Items 674.25, Discount -224.75, Total 773.25 — and customers reasonably read
   * that as the coupon never having applied. The Total was correct throughout;
   * the Items line was the one misreporting.
   *
   * `original_item_total` is the PRE-promotion figure. Where it is absent this
   * falls back to the post-promotion total, which zeroes itemDiscountTotal and
   * hides the Discount row: less informative, but still internally consistent.
   */
  /*
   * Medusa reports item_subtotal and original_item_subtotal as the same
   * PRE-discount figure, so the Items row shows either and the discount has to
   * come from the lines. See itemDiscountSubtotal in lib/gst.ts.
   */
  const originalItemSubtotal = cart?.original_item_subtotal ?? itemSubtotal

  /*
   * The catalogue MRP pair, or null when nothing in the cart was marked down.
   * Same helper, same rows and the same placement as the cart summary, so the
   * two screens state the same saving. See lib/cartMrp.ts.
   */
  const mrp = cartMrp(cart?.items)

  /*
   * Item-level discount only, deliberately NOT cart.discount_total. A
   * free-delivery coupon books its saving into discount_total as well, and that
   * saving is already shown by the struck-through Delivery row below —
   * subtracting it here too would reintroduce the same double-count in reverse.
   */
  const itemDiscountTotal = itemDiscountSubtotal(cart?.items)

  /*
   * The discount as a percentage of the pre-discount goods value, so the row
   * can read "Discount (25%)". Derived from the two figures already on screen
   * rather than read off a promotion, because a cart can carry several
   * promotions plus an automatic one and no single one of them is "the"
   * percentage. Null when it would round to 0%, since "(0%)" beside a real
   * saving reads as a bug.
   */
  const discountPercent =
    originalItemSubtotal > 0 && itemDiscountTotal > 0
      ? Math.round((itemDiscountTotal / originalItemSubtotal) * 100)
      : null

  const selectedShippingAmount =
    shippingOptions.find((o) => o.id === selectedShippingId)?.amount ?? 0
  /** The address and method already chosen, for step 2's summary cards. */
  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? null
  /** Null only when "same as delivery" is unticked and no billing address is picked yet. */
  const billingAddress = billingSame
    ? selectedAddress
    : addresses.find((a) => a.id === billingAddressId) ?? null
  const selectedShipping =
    shippingOptions.find((o) => o.id === selectedShippingId) ?? null

  /*
   * ==========================================================
   * GST INVOICE
   * ==========================================================
   *
   * Read back off the cart rather than held in React state, so it survives a
   * reload and so the value shown is always the value the order will actually
   * carry — the two cannot drift. See components/GstInvoiceField.tsx.
   */
  const gstInvoice =
    (cart?.metadata?.gst_invoice as GstInvoiceDetails | null | undefined) ?? null

  const applyGstInvoice = async (details: GstInvoiceDetails | null) => {
    if (!cart?.id) return
    try {
      await updateCartGstInvoice(cart.id, details)
      await refreshCart()
    } catch {
      /*
       * Swallowed deliberately: this is an addition to the invoice, not to the
       * order, and a failed write must not block checkout. The box reverts on
       * the next render because it reads from the cart, so the shopper sees it
       * did not take rather than being told it did.
       */
    }
  }
  // A shipping promotion (a typed coupon or an automatic one) zeroes the net
  // shipping while an option is still selected; the label must say Free too.
  const isFreeDelivery = shippingSubtotal < 0.001 && selectedShippingAmount > 0

  /**
   * The GST breakdown: CGST + SGST within the warehouse's own state, or a single
   * IGST row outside it. Shared with the order page — see lib/gst.ts for why the
   * per-component rupee figure has to be derived rather than read off the cart.
   */
  const gstRows = useMemo(
    () =>
      buildGstRows({
        items: cart?.items,
        shippingMethods: cart?.shipping_methods,
        taxTotal: cart?.tax_total,
      }),
    [cart],
  )

  // Seeds the new-address form with the customer's own name, without clobbering
  // anything they've already typed. Memoised so the effect below can depend on it.
  const prefillName = useCallback(() => {
    setForm((f) => ({
      ...f,
      first_name: f.first_name || user?.first_name || "",
      last_name: f.last_name || user?.last_name || "",
    }))
  }, [user?.first_name, user?.last_name])

  /*
   * `chooseShipping` lived here: it attached a picked option to the cart and
   * refreshed the totals. With one delivery mode there is nothing to pick, and
   * `loadShipping` below already attaches the only option the moment the
   * options load — which is what keeps `shipping_total` correct in the summary
   * from the first paint. Bring it back alongside the picker if a second
   * shipping method is ever offered.
   */

  const loadShipping = async (cartId: string, preferredId?: string | null) => {
    try {
      const options = await getShippingOptions(cartId)
      setShippingOptions(options)
      if (options.length === 0) return
      // Attach the default selection too, so the summary is correct on arrival
      // rather than only after the customer touches the radio group.
      const next = preferredId ?? options[0].id
      setSelectedShippingId(next)
      await addShippingMethod(cartId, next)
      await refreshCart()
    } catch (e) {
      console.log("Error loading shipping options:", e)
    }
  }

  useEffect(() => {
    if (!isReady) return
    let cancelled = false
    const load = async () => {
      setLoadingAddresses(true)
      try {
        const list = await getCustomerAddresses()
        if (cancelled) return
        setAddresses(list)
        if (list.length > 0) {
          const preferred = list.find((a) => a.is_default_shipping) || list[0]
          setSelectedAddressId(preferred.id)
          setShowAddressForm(false)
        } else {
          setShowAddressForm(true)
          prefillName()
        }
      } finally {
        if (!cancelled) setLoadingAddresses(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [isReady, prefillName])

  useEffect(() => {
    const regionId = cart?.region_id
    if (!regionId) return
    let cancelled = false
    getPaymentProviders(regionId).then((list) => {
      if (cancelled) return
      /*
       * Razorpay only, and the filter is deliberate rather than defensive.
       *
       * Cash on Delivery was Medusa's built-in manual provider,
       * "pp_system_default" — the checkout rendered every non-Razorpay provider
       * under that label. COD has been withdrawn, and the region seed no longer
       * enables the manual provider, but a store database seeded before that
       * change still has it switched on. Filtering here means such a store
       * simply does not offer COD, instead of offering a payment method the
       * business no longer honours.
       *
       * The consequence of an empty result is the "no payment methods" state
       * below, which is the honest outcome: without Razorpay credentials there
       * is genuinely no way to take money.
       */
      const ids = list
        .filter((p) => p.is_enabled !== false)
        .map((p) => p.id)
        .filter((id) => id.includes("razorpay"))
      setProviders(ids)
      setProvidersLoaded(true)
      setSelectedProvider((current) => current ?? ids[0] ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [cart?.region_id])

  useEffect(() => {
    if (cart?.id) loadShipping(cart.id, selectedShippingId)
    // `loadShipping` closes over `refreshCart`, which the cart context recreates on
    // every render. Depending on either would re-run this effect in a loop and
    // re-POST the shipping method endlessly, so the cart id is the only trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.id])

  useEffect(() => {
    if (!cart?.id || whatsappDefaultSavedFor.current === cart.id) return
    whatsappDefaultSavedFor.current = cart.id
    // Records the ticked default; a failed write only costs a reminder later.
    updateCartWhatsappOptIn(cart.id, true).catch(() => {})
    // Only the cart id matters: later changes are written by the checkbox handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.id])

  const handleWhatsappOptInChange = (checked: boolean) => {
    whatsappDefaultSavedFor.current = cart?.id ?? whatsappDefaultSavedFor.current
    setWhatsappOptIn(checked)
    if (cart?.id) {
      // Fire-and-forget: a failed write here only costs a reminder message
      // later, never blocks checkout, so it isn't awaited or surfaced as an
      // error.
      updateCartWhatsappOptIn(cart.id, checked).catch(() => {})
    }
  }

  const toCartAddress = (address: Address) => ({
    first_name: address.first_name,
    last_name: address.last_name,
    address_1: address.address_1,
    city: address.city,
    /*
     * The state, and the whole reason the cart gets taxed correctly. Medusa
     * recalculates tax lines on every address change, and the GST provider
     * reads `province` (of the delivery address) to decide CGST + SGST versus
     * IGST. An address saved before the State field existed has none, so this
     * can be undefined — the provider handles that by charging IGST and logging why.
     */
    province: address.province,
    country_code: "in",
    postal_code: address.postal_code,
    phone: address.phone,
  })

  /**
   * `list` is the address book to find the billing address in — passed after a
   * save, when the state has not caught up with the address just added yet.
   */
  const applyAddressToCart = async (address: Address, list: Address[] = addresses) => {
    if (!cart?.id) return
    const billing = billingSame
      ? address
      : list.find((a) => a.id === billingAddressId) ?? address
    await updateCartAddress(
      cart.id,
      toCartAddress(address),
      user?.email,
      toCartAddress(billing),
    )
    // The header's "Deliver to" follows the address the order ships to (QA BUG-10).
    if (address.postal_code) {
      setStoredDeliveryLocation({ pincode: address.postal_code, city: address.city ?? null })
      window.dispatchEvent(new Event(DELIVERY_LOCATION_EVENT))
    }
    await refreshCart()
    await loadShipping(cart.id)
    setStep(2)
  }

  const handleContinueWithSelected = async () => {
    const address = addresses.find((a) => a.id === selectedAddressId)
    if (!address) {
      setError("Please choose a delivery address.")
      return
    }
    if (!billingSame && !billingAddress) {
      setError("Please choose a billing address.")
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await applyAddressToCart(address)
    } catch (e: any) {
      setError(e?.message || "Failed to update shipping address.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveAddress = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const payload = {
        first_name: form.first_name,
        last_name: form.last_name,
        address_1: form.address_1,
        city: form.city,
        province: form.province,
        postal_code: form.postal_code,
        phone: `+91${form.phone}`,
        /* See the same field on the addresses page — Medusa's own column. */
        address_name: form.address_name.trim(),
      }
      const updated = editingAddressId
        ? await updateCustomerAddress(editingAddressId, payload)
        : await createCustomerAddress({
            ...payload,
            is_default_shipping: addresses.length === 0,
          })
      setAddresses(updated)
      /*
       * Ship to the address just saved — found by id, so the order of a long
       * list cannot hand back a different one. If the response somehow omits
       * it, the edited values are applied over the address as it was.
       */
      const saved = editingAddressId
        ? updated.find((a) => a.id === editingAddressId) ?? {
            ...addresses.find((a) => a.id === editingAddressId)!,
            ...payload,
          }
        : updated[updated.length - 1]
      setShowAddressForm(false)
      setEditingAddressId(null)
      /*
       * A billing address is only picked: the shopper is still choosing where
       * to deliver, so checkout stays on this step.
       */
      if (formFor === "billing") {
        setBillingAddressId(saved.id)
        return
      }
      setSelectedAddressId(saved.id)
      await applyAddressToCart(saved, updated)
    } catch (e: any) {
      setError(e?.message || "Failed to save address.")
    } finally {
      setIsLoading(false)
    }
  }

  /*
   * The points balance, loaded once the customer is known.
   *
   * Refreshed after every apply/remove rather than polled, because those are
   * the only two things that change what is available.
   */
  const refreshLoyalty = useCallback(async () => {
    if (!user) {
      setLoyalty(null)
      return
    }
    setLoyalty(await getLoyaltySummary(cart?.id))
  }, [user, cart?.id])

  useEffect(() => {
    void refreshLoyalty()
  }, [refreshLoyalty])

  /*
   * Points earned on the order just placed.
   *
   * Fetched rather than computed here, because the earn rate belongs to the
   * backend. The route answers correctly even before the accrual subscriber has
   * run — it recomputes with the same function the subscriber uses — so the
   * number shown is never wrong, only sometimes not yet settled.
   *
   * The retry exists purely so the nicer line wins. The subscriber fires on
   * `order.placed` through the Redis event bus, which takes longer than this
   * screen takes to render, so the FIRST response is almost always unsettled
   * and can only offer "worth ₹4 on your next order". A couple of re-reads a
   * second apart and the ledger has it, at which point the card can say "your
   * balance is now 44 points" instead. Bounded, because an event bus that
   * dropped the event would otherwise have this polling forever on a screen
   * the customer may leave open.
   */
  useEffect(() => {
    if (!placedOrder) return

    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempt = 0

    const load = async () => {
      attempt += 1
      /*
       * Both lookups together. They retry on the same schedule and for the same
       * reason — each is settled by a subscriber on `order.placed` — so pairing
       * them means one timer rather than two racing ones, and the confirmation
       * card settles in one step rather than twitching twice.
       */
      const [nextLoyalty, nextWallet] = await Promise.all([
        getOrderLoyalty(placedOrder.id),
        getOrderWallet(placedOrder.id),
      ])
      if (!live) return

      if (nextLoyalty) setEarnedOnOrder(nextLoyalty)
      if (nextWallet) setWalletOnOrder(nextWallet)

      const settled =
        Boolean(nextLoyalty?.settled) &&
        /*
         * An order that used no wallet money reports `settled: true` with a
         * spend of zero, so this does not hold the retry open on the ordinary
         * case.
         */
        Boolean(nextWallet?.settled)

      if (!settled && attempt < ORDER_LOYALTY_MAX_ATTEMPTS) {
        timer = setTimeout(() => void load(), ORDER_LOYALTY_RETRY_MS)
      }
    }

    void load()

    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [placedOrder])

  /**
   * ============================================================
   * ESTIMATED DELIVERY DATE
   * ============================================================
   *
   * One lookup serving both screens. Before the order is placed it answers for
   * the address being delivered to; afterwards it answers for the address the
   * order actually went to, which is the same place — but reading it off the
   * order means the confirmation screen keeps its date even if the customer's
   * address book changes underneath it.
   *
   * useDeliveryEta returns null for an unserviceable pincode, a failed lookup,
   * or a backend with no ETA, and every caller then renders no date at all
   * rather than a guess. The cart uses the same hook, so the date a shopper is
   * shown does not change as they move through checkout.
   */
  const etaPincode =
    placedOrder?.shipping_address?.postal_code ??
    selectedAddress?.postal_code ??
    null

  const deliveryEta = useDeliveryEta(etaPincode ? String(etaPincode) : null)

  /*
   * The wallet balance, loaded once the customer is known. Same arrangement as
   * the points balance above, and refreshed at the same moments.
   */
  const refreshWallet = useCallback(async () => {
    if (!user) {
      setWallet(null)
      return
    }
    setWallet(await getWalletSummary(cart?.id))
  }, [user, cart?.id])

  useEffect(() => {
    void refreshWallet()
  }, [refreshWallet])

  /**
   * Rebuilds the cart's credit lines to match what the customer has switched on,
   * POINTS FIRST, and returns nothing — the cart is re-read by the caller.
   *
   * WHY BOTH ARE ALWAYS REBUILT, even to change one
   * -----------------------------------------------
   * Each backend route caps itself against what is still owed on the cart AT
   * THE MOMENT IT RUNS. That makes the pair correct in any order but not
   * order-INDEPENDENT, and the difference matters: a customer with 40 points and
   * a ₹2,000 balance on a ₹900 order who switches the wallet on first has the
   * wallet swallow the whole order, leaving nothing for the points to apply to.
   * Their points then silently do nothing.
   *
   * Points first is the right precedence because points are the more restricted
   * currency — they have a minimum spend, they cannot be topped up, and they
   * expire in every loyalty scheme that ever gains an expiry. Wallet money keeps
   * its value and can be spent on the next order just as well. So the customer
   * ends up spending the perishable one.
   *
   * Making that deterministic means the sequence cannot depend on which switch
   * was touched, so every change goes through this one function: strip both,
   * then apply points, then apply the wallet. Four round trips in the worst
   * case, on a screen where correctness beats latency.
   *
   * `handled` distinguishes a failure to apply from a failure to remove. An
   * apply that fails is reported to the customer against the right switch; a
   * remove that fails is genuinely unexpected and re-thrown.
   */
  const resyncCartCredits = useCallback(
    async (want: { points: boolean; wallet: boolean }) => {
      if (!cart?.id) return
      const cartId = cart.id

      /*
       * Shipping first, exactly as applyCode does for coupons, so both backend
       * routes cap against the real order value including delivery. Skip it and
       * a customer who switches something on before choosing a delivery option
       * is allowed less than the order can actually absorb.
       */
      if (selectedShippingId) {
        await addShippingMethod(cartId, selectedShippingId)
      }

      /*
       * Strip both, unconditionally. Removing when nothing is applied is a
       * documented no-op on both routes, so there is no need to check first —
       * and checking would mean trusting a cart snapshot that may be seconds
       * stale.
       */
      /*
       * Both wallet mechanisms are torn down, not just the credit line. A cart
       * can be carrying either, and rebuilding on top of a leftover payment
       * session would reserve money twice.
       */
      await cancelWalletPayment(cartId)
      await removeWallet(cartId)
      await removeLoyaltyPoints(cartId)

      if (want.points) {
        try {
          await applyLoyaltyPoints(cartId)
        } catch (e: any) {
          setLoyaltyError(e?.message || "Could not use your loyalty points.")
        }
      }

      if (want.wallet) {
        try {
          /*
           * Apply as a CREDIT LINE first, always. It is the only call that can
           * work out how much of the order the wallet can take, and it reports
           * `covers_order` — which is what decides whether this should instead
           * be a real payment.
           */
          const applied = await applyWallet(cartId)

          if (applied.wallet.covers_order) {
            /*
             * The wallet can settle the whole order, so PROMOTE it from a
             * credit line to a real payment. That route strips the credit line
             * and creates a `pp_wallet_wallet` session, which is what makes the
             * order come out with its true total and a captured payment
             * instead of "₹0, Not paid".
             *
             * Promoted here rather than at place-order time so the summary the
             * customer reads is the summary the order will have. Doing it later
             * would show them a ₹0 total and then record a ₹369.22 order.
             *
             * If promotion fails, the credit line is still in place and the
             * order is still payable — just recorded the old way. So this is
             * reported and NOT re-thrown: a reporting shortcoming must not
             * block a customer from checking out.
             */
            try {
              await payWithWallet(cartId)
            } catch (e: any) {
              setWalletError(
                e?.message ||
                  "Your wallet will still pay for this order, but we could not record it as a wallet payment.",
              )
            }
          }
        } catch (e: any) {
          setWalletError(e?.message || "Could not use your wallet balance.")
        }
      }
    },
    [cart?.id, selectedShippingId],
  )

  /**
   * Flips the points switch.
   *
   * Errors are shown next to the switch and are already customer-facing — the
   * backend returns the reason (not enough points, order too small, points held
   * by another open checkout).
   *
   * The cart is re-read whether this succeeded or failed, because
   * `resyncCartCredits` strips both credit lines before it re-applies either:
   * on a failure the cart can be at full price, and the summary on screen must
   * be the price that would actually be charged.
   */
  const handleToggleLoyalty = async () => {
    if (!cart?.id) return
    setLoyaltyBusy(true)
    setLoyaltyError(null)
    setWalletError(null)
    try {
      await resyncCartCredits({
        points: !loyaltyApplied,
        /* The wallet keeps whatever state it was in. */
        wallet: walletApplied,
      })
    } catch (e: any) {
      setLoyaltyError(e?.message || "Could not update your loyalty points.")
    } finally {
      await refreshCart()
      await refreshLoyalty()
      await refreshWallet()
      setLoyaltyBusy(false)
    }
  }

  /**
   * Flips the wallet toggle.
   *
   * Note what happens when this switches the wallet ON and the balance covers
   * the whole order: `cartTotal` becomes zero, `paymentNeeded` becomes false,
   * and the payment-method section below disappears in favour of a line saying
   * no payment is needed. That is not a special case handled here — it falls out
   * of the cart total, which is the only thing this page trusts.
   */
  const handleToggleWallet = async () => {
    if (!cart?.id) return
    setWalletBusy(true)
    setWalletError(null)
    setLoyaltyError(null)
    try {
      await resyncCartCredits({
        /* Points keep whatever state they were in. */
        points: loyaltyApplied,
        wallet: !walletApplied,
      })
    } catch (e: any) {
      setWalletError(e?.message || "Could not update your wallet.")
    } finally {
      await refreshCart()
      await refreshLoyalty()
      await refreshWallet()
      setWalletBusy(false)
    }
  }

  const loadCoupons = async (cartId: string) => {
    setCouponsLoading(true)
    try {
      setCoupons(await getCoupons(cartId))
    } finally {
      setCouponsLoading(false)
    }
  }

  /**
   * Applies a code. Shipping is attached first because a free-delivery coupon can
   * only discount a shipping method that is already on the cart.
   *
   * Throws on failure so the coupon sheet can surface the reason on its own row;
   * the inline form catches it separately.
   */
  const applyCode = async (code: string) => {
    if (!cart?.id) return
    if (selectedShippingId) {
      await addShippingMethod(cart.id, selectedShippingId)
    }
    await applyCoupon(cart.id, code)
    await refreshCart()
    await loadCoupons(cart.id)
  }

  const removeCode = async (code: string) => {
    if (!cart?.id) return
    await removeCoupon(cart.id, code)
    await refreshCart()
    await loadCoupons(cart.id)
  }

  const handleApplyCoupon = async () => {
    if (!cart?.id || !couponCode.trim()) return
    setCouponLoading(true)
    setCouponError(null)
    try {
      await applyCode(couponCode.trim())
      setCouponCode("")
    } catch (e: any) {
      // The backend returns a customer-facing reason (invalid code, minimum not
      // met, coupon doesn't match the cart's items).
      setCouponError(e?.message || "Could not apply this coupon.")
    } finally {
      setCouponLoading(false)
    }
  }

  const handleRemoveCoupon = async () => {
    if (!cart?.id || !appliedCoupon) return
    setCouponLoading(true)
    setCouponError(null)
    try {
      await removeCode(appliedCoupon)
    } catch (e: any) {
      setCouponError(e?.message || "Could not remove this coupon.")
    } finally {
      setCouponLoading(false)
    }
  }

  /** Sheet actions mark only their own row busy, and let errors bubble to it. */
  const sheetApply = async (code: string) => {
    setBusyCode(code)
    setCouponError(null)
    try {
      await applyCode(code)
    } finally {
      setBusyCode(null)
    }
  }

  const sheetRemove = async (code: string) => {
    setBusyCode(code)
    try {
      await removeCode(code)
    } finally {
      setBusyCode(null)
    }
  }

  const openCouponSheet = async () => {
    setSheetOpen(true)
    if (cart?.id) await loadCoupons(cart.id)
  }

  const handlePlaceOrder = async () => {
    if (!cart?.id) return
    if (subscriptionBlocker) {
      setError(subscriptionBlocker)
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      if (selectedShippingId) {
        await addShippingMethod(cart.id, selectedShippingId)
      }

      /*
       * Rebuild the credit lines immediately before paying, and before the
       * payment session is opened so Razorpay is asked for the right amount.
       *
       * A credit line is a FIXED rupee amount that Medusa's cart refresh never
       * revisits, so a customer who switched points or their wallet on and then
       * changed the cart in another tab would otherwise pay against a stale
       * figure. Both apply routes rebuild from scratch, which re-clamps them to
       * whatever the cart is worth now.
       *
       * `resyncCartCredits` also guarantees the points-first precedence one last
       * time, which matters here in a way it does not when a switch is tapped:
       * if the cart shrank, the wallet must be the side that gives ground.
       *
       * Whatever happens, the cart is re-read before going further. Both routes
       * strip before they re-apply, so a failure can leave the cart at full
       * price — and charging more than the price on screen is the one outcome
       * this whole block exists to prevent.
       */
      if (loyaltyApplied || walletApplied) {
        await resyncCartCredits({
          points: loyaltyApplied,
          wallet: walletApplied,
        })

        const rebuilt = await refreshCart()
        await refreshLoyalty()
        await refreshWallet()

        /*
         * Stop if the amount to be charged changed, and say so.
         *
         * `resyncCartCredits` reports its own reasons against the right switch,
         * so this only adds the sentence that makes them actionable: check the
         * summary before continuing. Proceeding silently would charge a total
         * the customer never saw.
         */
        const rebuiltTotal = rebuilt?.total ?? 0
        if (Math.abs(rebuiltTotal - cartTotal) > 0.001) {
          setError(
            "Your order total has changed. Please check the summary below before placing the order.",
          )
          return
        }
      }

      /*
       * A cart that is fully covered by credit lines needs NO PAYMENT AT ALL,
       * and this is where that is acted on.
       *
       * Medusa's `validateCartPaymentsStep` returns early when
       * `credit_line_total >= 0 && total <= 0`, so `completeCart` places the
       * order with no payment session. Creating one anyway would ask Razorpay
       * for ₹0, which it refuses — so both the session and the modal are skipped
       * and the cart is completed directly.
       *
       * Read off `paymentNeeded`, which is derived from the cart total, rather
       * than from "did the wallet cover it" — the cart is the only thing on this
       * page that knows what is actually owed.
       */
      if (paymentNeeded) {
        /*
         * No fallback provider. This used to read
         * `selectedProvider ?? 'pp_system_default'`, which quietly placed the
         * order as Cash on Delivery whenever the provider list had not loaded.
         * With COD withdrawn there is nothing safe to fall back TO, so an
         * unresolved provider stops the order rather than completing it by a
         * route the store no longer honours.
         */
        const providerId = selectedProvider
        if (!providerId) {
          throw new Error(
            "No payment method is available right now. Please refresh and try again.",
          )
        }
        /*
         * A subscription cart gets its session from the subscription route,
         * which computes the mandate ceiling server-side and has the provider
         * create a Razorpay order that registers the mandate with this payment.
         * The handshake call below is the same for both.
         */
        const session = hasSubscription
          ? (await createSubscriptionPaymentSession(cart.id, autopayMethod)).payment_session
          : await initiatePaymentSession(cart.id, providerId)

        /*
         * Razorpay needs the customer to authorize the payment in its own Checkout
         * before the cart can be completed. The backend created a Razorpay order and
         * returned its id plus the public key on the session, so nothing about the
         * payment is configured or computed here.
         */
        if (providerId.includes("razorpay")) {
          const data = (session?.data ?? {}) as Record<string, any>
          const orderId = data.razorpay_order_id as string | undefined
          const keyId = data.key_id as string | undefined

          if (!orderId || !keyId) {
            throw new Error(
              "Payment could not be started. Please try again in a moment.",
            )
          }

          /*
           * Razorpay must ask for exactly the total the customer is looking at.
           *
           * The session's amount is the cart total at the moment the backend
           * created it, AFTER the shipping method and credit lines above were
           * re-applied. If any of that moved the total, the Razorpay page
           * would show a different figure from this page's summary. Stop
           * before opening it, refresh the summary, and let the customer
           * press Place Order again on the amount they can now see.
           */
          const shownPaise = Math.round(cartTotal * 100)
          const askedPaise = Math.round(Number(data.amount_in_paise ?? NaN))
          if (!Number.isFinite(askedPaise) || askedPaise !== shownPaise) {
            const fresh = await refreshCart()
            setError(
              `Your order total has been updated to ${formatCurrency(
                fresh?.total ?? askedPaise / 100,
                cart?.currency_code,
              )}. Please check the summary and press Place Order again.`,
            )
            return
          }

          const handshake: RazorpayHandshake = await openRazorpayCheckout({
            keyId,
            orderId,
            amountInPaise: Number(data.amount_in_paise ?? 0),
            currency: String(data.currency ?? "INR"),
            storeName: "KUDLZ Pets",
            description: `Order for ${realEmail(user?.email) || "your cart"}`,
            customer: {
              name: [user?.first_name, user?.last_name]
                .filter(Boolean)
                .join(" "),
              email: realEmail(user?.email) || undefined,
              contact: addresses.find((a) => a.id === selectedAddressId)?.phone,
            },
            ...(hasSubscription && data.razorpay_customer_id
              ? {
                  recurring: {
                    customerId: String(data.razorpay_customer_id),
                    method: data.method === "card" ? ("card" as const) : ("upi" as const),
                  },
                }
              : { methodFilter: selectedPaymentMethod }),
          })

          /*
           * Hand the signed result back so the backend can verify it. The provider
           * recognizes a completed handshake and keeps the order that was actually
           * paid rather than creating a new one.
           */
          await initiatePaymentSession(cart.id, providerId, {
            ...data,
            razorpay_payment_id: handshake.razorpay_payment_id,
            razorpay_signature: handshake.razorpay_signature,
          })
        }
      }

      const res = await completeCart(cart.id)
      if (res.type === "order" && res.order) {
        setPlacedOrder(res.order)
        res.order.items?.forEach((item) => {
          if (item.product_id) {
            trackEvent("product_purchased", { productId: item.product_id })
          }
        })
        await resetCart()
        setStep(3)
      } else {
        /*
         * Medusa returns type "cart" when completion was rejected — the cart is
         * still live and no order exists. The app fabricates a placeholder order
         * here; that's misleading on the web, where the customer would be shown
         * a confirmation for an order that was never placed. Surface the failure
         * instead and leave the cart intact so they can retry.
         */
        setError(
          "We couldn't complete your order. Your cart is unchanged; please check your details and try again.",
        )
      }
    } catch (e: any) {
      setError(e?.message || "Could not complete order.")
    } finally {
      setIsLoading(false)
    }
  }

  if (!isReady) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading checkout" />
      </div>
    )
  }

  /* ---- Step 3: order confirmation ---- */
  /**
   * ============================================================
   * ORDER CONFIRMATION
   * ============================================================
   *
   * Restyled to the confirmation design: a green tick, the order reference and
   * the date it was placed, then two columns — what is being delivered and when
   * on the left, where it is going and what it earned on the right.
   *
   * STILL AN INLINE STATE OF /checkout rather than its own route, which is why
   * it lives in this file. The trade-off: a refresh here loses the screen and
   * returns an empty checkout, because `placedOrder` is component state. That
   * is the existing behavior and is unchanged; the customer's order is safe
   * either way and My Orders has it.
   *
   * THE ORDER SUMMARY CARD IS KEPT, though the design does not show one. It
   * carries the wallet and loyalty-point breakdown, and the comments on it
   * explain a real bug that was fixed there — a customer who paid partly from
   * their wallet needs to see which figure was actually charged. Dropping it to
   * match a mock would have removed the answer to the most likely question on
   * the screen. It sits below the address rather than in the middle of it.
   */
  if (step === 3 && placedOrder) {
    const customerName = placedOrder.shipping_address?.first_name
    const placedSubscriptionPlan =
      placedOrder.items?.map((item) => subscriptionOfLine(item)).find(Boolean) ?? null

    const placedOn = new Date(placedOrder.created_at).toLocaleDateString(
      "en-IN",
      { day: "numeric", month: "short", year: "numeric" },
    )

    return (
      <div className="mx-auto w-full max-w-[1000px] px-[clamp(16px,3.5vw,56px)] py-8 md:py-10">
        {/* ==================================================
            CONFIRMATION
           ================================================== */}

        <div className="flex flex-col items-center text-center">
          <span className="flex h-[74px] w-[74px] items-center justify-center rounded-full bg-[#494b89] shadow-[0_8px_24px_rgba(73,75,137,0.25)]">
            <CheckCircle className="h-10 w-10 text-white" aria-hidden="true" />
          </span>

          <h1 className="kudlz-heading mt-5 text-[28px] md:text-[34px]">
            Order confirmed!
          </h1>

          <p className="mt-2 text-[15px] text-[#454787] md:text-[16px]">
            {customerName ? `Thank you, ${customerName}, ` : "Thank you, "}
            your order is on its way.
          </p>

          <p className="mt-1 text-[14px] text-[#8283ae]">
            {formatOrderReference(placedOrder)} · Placed {placedOn}
          </p>
        </div>

        {/* ==================================================
            SUBSCRIPTION

            For a first Subscribe & Save order. The date is
            the order date plus the plan's period — the same
            calculation the backend makes when it creates the
            subscription from this order.
           ================================================== */}
        {placedSubscriptionPlan && (
          <div className="mx-auto mt-7 flex max-w-[640px] items-start gap-3 rounded-[16px] border border-[#dcdce8] bg-[#f2f3f8] p-5">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-kudlz-coral" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[16px] font-bold text-kudlz-primary">Your subscription is active.</p>
              <p className="mt-1 text-[14.5px] leading-[1.6] text-[#454787]">
                Your next order will be processed on{" "}
                <strong>
                  {formatIstNumericDate(
                    estimatedNextOrderDate(placedSubscriptionPlan.frequency_days, new Date(placedOrder.created_at)),
                  )}
                </strong>
                . We&apos;ll remind you 3 days before.
              </p>
              <Link
                href="/profile/subscriptions"
                className="mt-2 inline-flex text-[14px] font-bold text-[#7778a7] underline underline-offset-2"
              >
                Manage your subscription from My Account
              </Link>
            </div>
          </div>
        )}

        {/* ==================================================
            DETAIL
           ================================================== */}

        <div className="mt-9 grid gap-4 md:grid-cols-[1.35fr_1fr] md:gap-5">
          {/* ---------- WHAT AND WHEN ---------- */}

          <div className="rounded-[16px] border border-[var(--kudlz-border)] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[16px] font-bold text-kudlz-primary">
                {deliveryEta ? "Estimated delivery" : "Your order"}
              </p>

              {/*
                Only rendered once the serviceability lookup has returned a real
                ETA for this pincode. No lookup, no date — never a placeholder.
              */}
              {deliveryEta && (
                <span className="shrink-0 rounded-full bg-[#f2f3f8] px-3 py-1 text-[13px] font-semibold text-kudlz-coral-ink">
                  {deliveryEta.toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              )}
            </div>

            {/*
              A static line, not a tracking panel, and deliberately so.
              
              A parcel gets its AWB when someone in the warehouse creates the
              fulfillment, which on this store is a manual step taken well after
              checkout. So at this exact moment a tracking lookup is guaranteed
              to come back empty — fetching it would spend a request to render
              "Preparing your order" one hundred percent of the time.
              
              Setting the expectation in one sentence is more honest and costs
              nothing. Real tracking lives on the order page, where by the time
              anyone looks there is usually something to show.
            */}
            <p className="mt-3 text-[14px] text-[#7879a8]">
              We&apos;ll email you tracking details once your order ships. You
              can also follow it from your order page at any time.
            </p>

            <ul className="mt-4 space-y-3.5">
              {placedOrder.items?.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <span className="relative h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[10px] bg-[#f2f3f8]">
                    <ProductImage
                      src={item.thumbnail}
                      alt={item.title}
                      sizes="56px"
                      iconClassName="h-5 w-5"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-kudlz-primary">
                      {item.title}
                    </span>

                    {/*
                      The line as ordered: quantity and what those units list
                      at, before any order-level discount. The authoritative
                      money — discounts, GST, wallet and points — is the Order
                      Summary card below, which is the one that has to add up.
                    */}
                    <span className="mt-0.5 block text-[13px] text-[#8283ae]">
                      Qty {item.quantity} ·{" "}
                      {formatCurrency(
                        item.subtotal ?? item.unit_price * item.quantity,
                        placedOrder.currency_code,
                      )}
                    </span>
                  </span>
                </li>
              ))}
            </ul>

            {!placedOrder.items?.length && (
              <p className="mt-4 flex items-center gap-2 text-[14px] text-[#8283ae]">
                <Package className="h-4 w-4" aria-hidden="true" />
                Your items are listed in My Orders.
              </p>
            )}
          </div>

          {/* ---------- WHERE, AND WHAT IT EARNED ---------- */}

          <div className="flex flex-col gap-4">
            {placedOrder.shipping_address && (
              <div className="rounded-[16px] border border-[var(--kudlz-border)] bg-white p-5">
                <p className="text-[16px] font-bold text-kudlz-primary">
                  Shipping to
                </p>

                <address className="mt-3 space-y-0.5 text-[14px] not-italic leading-[20px] text-[#454787]">
                  <p className="font-semibold text-kudlz-primary">
                    {[
                      placedOrder.shipping_address.first_name,
                      placedOrder.shipping_address.last_name,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  </p>

                  {placedOrder.shipping_address.address_1 && (
                    <p>{placedOrder.shipping_address.address_1}</p>
                  )}
                  {placedOrder.shipping_address.address_2 && (
                    <p>{placedOrder.shipping_address.address_2}</p>
                  )}

                  <p>
                    {[
                      placedOrder.shipping_address.city,
                      placedOrder.shipping_address.province,
                      placedOrder.shipping_address.postal_code,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>

                  {placedOrder.shipping_address.phone && (
                    <p>{placedOrder.shipping_address.phone}</p>
                  )}
                </address>
              </div>
            )}

            {/*
              Points earned, in its own card because it is the one piece of good
            news on this screen the customer did not already know.

            Rendered only once the lookup has returned AND earned something. A
            zero-point order (a very small one, or a guest checkout) gets nothing
            rather than "You earned 0 points", which reads as a failed reward. The
            card simply appears a beat after the screen; nothing is blocked on it.
          */}
            {earnedOnOrder && earnedOnOrder.earned > 0 && (
              <div className="flex w-full items-center gap-3.5 rounded-[16px] border border-[#dedeea] bg-[#f2f3f8] p-5 text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f2f3f8]">
                  <Sparkles
                    className="h-5 w-5 text-[var(--kudlz-orange)]"
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold text-kudlz-primary">
                    You earned {earnedOnOrder.earned} KUDLZ Point
                    {earnedOnOrder.earned === 1 ? "" : "s"}
                  </span>
                  <span className="mt-0.5 block text-[14px] text-[#414284]">
                    {/*
                    The running balance when the ledger has it, and the rupee
                    value when it does not — rather than a placeholder. Both are
                    true statements; only one is available immediately.
                  */}
                    {earnedOnOrder.balance_after !== null
                      ? `Your balance is now ${earnedOnOrder.balance_after} points`
                      : `Worth ${formatCurrency(
                          earnedOnOrder.earned * earnedOnOrder.point_value,
                          placedOrder.currency_code,
                        )} on your next order`}
                  </span>
                </span>
              </div>
            )}

            <div className="w-full rounded-[16px] border border-[var(--kudlz-border)] bg-white p-5 text-left">
              <p className="text-[16px] font-bold text-kudlz-primary">
                Order Summary
              </p>
              <p className="mt-2 text-[14px] text-[#454787]">
                Status: {placedOrder.status.toUpperCase()}
              </p>
              {/*
              Broken out when credit lines were used, because on an ORDER Medusa
              leaves `total` gross — credit lines are NOT netted off it, unlike on
              a cart. Showing `total` alone here would tell a customer who just
              paid ₹460 that they paid ₹800.

              The wallet figure comes from its own lookup rather than from the
              order's `credit_line_total`, which is the SUM of the wallet and the
              points. The points line is then the remainder, so the two always add
              back up to the total Medusa netted off and neither can be
              double-counted.
            */}
              {(placedOrder.credit_line_total ?? 0) > 0 ||
              walletOnOrder?.mode === "payment" ? (
                <>
                  <p className="mt-1 text-[14px] text-[#454787]">
                    Order total:{" "}
                    {formatCurrency(
                      placedOrder.total,
                      placedOrder.currency_code,
                    )}
                  </p>
                  {/*
                  Only in CREDIT-LINE mode is the wallet a deduction from the
                  order total. In payment mode the total is the real figure and
                  the wallet paid it — shown below the Paid line instead.
                */}
                  {walletOnOrder?.mode === "credit_line" &&
                    (walletOnOrder?.spent ?? 0) > 0 && (
                      <p className="mt-1 text-[14px] text-[#4f508d]">
                        Paid from wallet: -
                        {formatCurrency(
                          walletOnOrder.spent,
                          placedOrder.currency_code,
                        )}
                      </p>
                    )}
                  {/*
                  Points are the remainder of `credit_line_total` once the
                  wallet's credit-line share is taken out — which is zero in
                  payment mode, so this correctly becomes the whole figure there.
                */}
                  {(placedOrder.credit_line_total ?? 0) -
                    (walletOnOrder?.mode === "credit_line"
                      ? (walletOnOrder?.spent ?? 0)
                      : 0) >
                    0.001 && (
                    <p className="mt-1 text-[14px] text-[#4f508d]">
                      KUDLZ Points: -
                      {formatCurrency(
                        (placedOrder.credit_line_total ?? 0) -
                          (walletOnOrder?.mode === "credit_line"
                            ? (walletOnOrder?.spent ?? 0)
                            : 0),
                        placedOrder.currency_code,
                      )}
                    </p>
                  )}
                  <p className="mt-1 text-[14px] font-bold text-kudlz-primary">
                    {/*
                    "Nothing left to pay" rather than "Paid: ₹0.00" when the
                    balance covered the lot — which is now a real outcome. A ₹0
                    figure on a confirmation screen reads as a failed payment, and
                    this order needed no payment at all.
                  */}
                    {walletOnOrder?.mode === "payment"
                      ? /*
                         * Payment mode: the wallet paid the total, so the honest
                         * line names the method rather than saying "Paid: ₹0" (it
                         * was not zero) or "fully covered" (it was paid, not
                         * discounted).
                         */
                        `Paid from wallet: ${formatCurrency(
                          walletOnOrder.spent,
                          placedOrder.currency_code,
                        )}`
                      : Math.max(
                            0,
                            placedOrder.total -
                              (placedOrder.credit_line_total ?? 0),
                          ) > 0.001
                        ? `Paid: ${formatCurrency(
                            Math.max(
                              0,
                              placedOrder.total -
                                (placedOrder.credit_line_total ?? 0),
                            ),
                            placedOrder.currency_code,
                          )}`
                        : "Nothing left to pay, fully covered"}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-[14px] text-[#454787]">
                  Total:{" "}
                  {formatCurrency(placedOrder.total, placedOrder.currency_code)}
                </p>
              )}
              {/*
              The balance left, once the ledger has caught up. Shown because the
              first thing anybody wants after paying from a wallet is to know what
              is left in it, and omitted while the debit is still in flight rather
              than guessing at it.
            */}
              {(walletOnOrder?.spent ?? 0) > 0 &&
                walletOnOrder?.balance_after !== null &&
                walletOnOrder?.balance_after !== undefined && (
                  <p className="mt-2 text-[14px] text-[#414284]">
                    Wallet balance:{" "}
                    {formatCurrency(
                      walletOnOrder.balance_after,
                      placedOrder.currency_code,
                    )}
                  </p>
                )}
            </div>
          </div>
        </div>

        {/* ==================================================
            NEXT STEPS
           ==================================================

            "Track Order" goes to this order's own tracking page
            — the four-step progress screen at /order/[id] —
            rather than to the orders list, which is one more
            click away from the thing the button names.
        */}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/order/${placedOrder.id}`}
            className="kudlz-button-accent h-[50px] flex-1 text-base"
          >
            Track Order
          </Link>

          <Link
            href="/"
            className="flex h-[50px] flex-1 items-center justify-center rounded-[10px] border border-[#e3e4ed] bg-white text-base font-semibold text-[#414284] transition-colors hover:border-[#bcbcd3]"
          >
            Continue Shopping
          </Link>
        </div>

        {/*
          Kept as a plain link rather than a third button: most customers want
          the two above, and a customer looking for the full list is looking
          for it deliberately.
        */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => router.replace("/orders")}
            className="text-[13.5px] font-semibold text-[var(--kudlz-orange)] transition-opacity hover:opacity-75"
          >
            View all my orders
          </button>
        </div>
      </div>
    )
  }

  /**
   * ============================================================
   * ORDER SUMMARY
   * ============================================================
   *
   * Moved out of the step-2 column into a sidebar that is present on BOTH
   * steps, which is what the redesign is really for: the figure the customer is
   * deciding on stays on screen while they pick an address or a payment method,
   * instead of appearing only once they have scrolled past everything else.
   *
   * THE TOTALS ROWS THEMSELVES ARE UNCHANGED — see the long note inside, which
   * explains why their order is what it is and must stay that way. Only where
   * the card sits has moved.
   */
  const orderSummary = (
    <div className="commerce-summary overflow-hidden rounded-[18px] border border-kudlz-border bg-white">
      <div className="border-b border-kudlz-divider px-5 py-4">
        <h2 className="font-display text-[16px] font-bold tracking-[-0.01em] text-kudlz-primary">
          Order Summary
        </h2>
      </div>

      {/* ==================================================
          LINE ITEMS

          What is actually being bought — which this page never
          showed at all before, so checking it meant going back
          to the cart and starting the flow again.
         ================================================== */}

      {cart?.items && cart.items.length > 0 && (
        <ul className="border-b border-kudlz-divider px-5 py-4">
          {cart.items.map((item) => (
            <li key={item.id} className="flex gap-3 py-2 first:pt-0 last:pb-0">
              <span className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[10px] border border-[#f2f3f8] bg-kudlz-coral-light">
                <ProductImage
                  src={item.thumbnail}
                  alt=""
                  sizes="52px"
                  iconClassName="h-4 w-4"
                />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-kudlz-primary">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[12.5px] text-[#8283ae]">
                  Qty: {item.quantity}
                </span>
              </span>

              {/* The same figure and the same badge the cart line shows: the
                  catalogue price of the goods, with the MRP struck through and
                  the product's own markdown beside it. The coupon is NOT in
                  this number — it is subtracted once, in the summary below, and
                  putting it here too would print a percentage off that no
                  single product was marked down by. See the long comment on
                  renderItem in app/cart/page.tsx. */}
              <span className="shrink-0 text-right">
                <span className="block text-[13.5px] font-bold text-kudlz-primary">
                  {formatCurrency(
                    item.subtotal ?? item.unit_price * item.quantity,
                    cart?.currency_code,
                  )}
                </span>
                {(() => {
                  const lineList = lineMrp(item)
                  if (!lineList) return null
                  return (
                    <span className="mt-0.5 block whitespace-nowrap text-[12px]">
                      <span className="text-[#9d9ec0] line-through">
                        {formatCurrency(lineList.mrpTotal, cart?.currency_code)}
                      </span>{" "}
                      <span className="font-bold text-[#4b4c8b]">
                        {lineList.percentOff}% off
                      </span>
                    </span>
                  )
                })()}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="px-5 py-4">
        {/* ---- Order summary ---- */}
        <div className="commerce-summary mt-6 rounded-kudlz-card border border-kudlz-border bg-white p-4">
          {/*
                ROW ORDER IS DELIBERATE and must stay this way, because the
                column has to be followable top to bottom:

                  Items + Delivery + Platform fee - Discount + GST - Points - Wallet = Total

                The platform fee sits with Delivery: it is charged per order,
                with no GST and no discount on it. Delivery sits above Discount so the two "what the goods and the
                shipping cost" lines are together and every reduction is below
                them. GST sits under the discount because that is the order the
                tax is actually computed in: a discounted line is taxed on the
                DISCOUNTED amount, not on the full price, so showing GST above
                the discount would imply tax on a figure nobody was charged tax
                on. See lib/gst.ts, which derives each row from the line's own
                tax_total for exactly that reason.

                Points and Wallet come last because they are not part of what
                the order costs — they are ways of paying for it.
              */}
          {/* The catalogue MRP pair, the same two rows the cart summary shows
              and for the same reason — a shopper who saw "₹650.00  16% off" on
              the product page should still see that markdown here. Kept above
              Items and separate from Discount because it is already inside the
              price Medusa charges; see lib/cartMrp.ts. Absent when no line
              carries an MRP. */}
          {mrp && (
            <>
              <div className="mb-2 flex justify-between">
                <span className="text-sm text-[#8283ae]">Total MRP</span>
                <span className="text-sm font-semibold text-kudlz-primary">
                  {formatCurrency(mrp.mrpTotal, cart?.currency_code)}
                </span>
              </div>
              <div className="mb-2 flex justify-between">
                <span className="text-sm text-[#8283ae]">
                  MRP discount{" "}
                  <span className="text-[#9d9ec0]">({mrp.percentOff}% off)</span>
                </span>
                <span className="text-sm font-semibold text-[#4f508d]">
                  −{formatCurrency(mrp.savings, cart?.currency_code)}
                </span>
              </div>
            </>
          )}
          <div className="mb-2 flex justify-between">
            <span className="text-sm text-[#8283ae]">Items</span>
            <span className="text-sm font-semibold text-kudlz-primary">
              {formatCurrency(originalItemSubtotal, cart?.currency_code)}
            </span>
          </div>
          <div className="mb-2 flex justify-between">
            <span className="text-sm text-[#8283ae]">Delivery</span>
            {/*
              The "updating delivery" spinner that used to sit here went with
              the delivery picker: with one shipping method attached once on
              load, there is no in-flight change for it to report.
            */}
            {isFreeDelivery ? (
              <span className="flex items-center gap-2">
                <span className="text-sm text-[#9d9ec0] line-through">
                  {formatCurrency(selectedShippingAmount, cart?.currency_code)}
                </span>
                <span className="text-sm font-bold text-[#4f508d]">FREE</span>
              </span>
            ) : (
              <span className="text-sm font-semibold text-kudlz-primary">
                {formatCurrency(shippingSubtotal, cart?.currency_code)}
              </span>
            )}
          </div>
          {platformFee > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-[#8283ae]">Platform fee</span>
              <span className="text-sm font-semibold text-kudlz-primary">
                {formatCurrency(platformFee, cart?.currency_code)}
              </span>
            </div>
          )}
          {itemDiscountTotal > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-[#8283ae]">
                Discount
                {discountPercent ? (
                  <span className="text-[#9d9ec0]"> ({discountPercent}%)</span>
                ) : null}
              </span>
              <span className="text-sm font-semibold text-[#4f508d]">
                -{formatCurrency(itemDiscountTotal, cart?.currency_code)}
              </span>
            </div>
          )}

          {/*
                GST, itemised. Two rows intra-state (CGST + SGST) or one
                inter-state (IGST) — the split the tax provider decided from the
                delivery state, shown rather than folded silently into the Total.
                Nothing renders before a delivery address is set, because Medusa
                has not calculated tax yet and an empty GST row would read as
                "no GST payable".
              */}
          {gstRows.map((row) => (
            <div key={row.code} className="mb-2 flex justify-between">
              <span className="text-sm text-[#8283ae]">
                {row.code}
                {row.rate !== null && (
                  <span className="text-[#9d9ec0]"> @ {row.rate}%</span>
                )}
              </span>
              <span className="text-sm font-semibold text-kudlz-primary">
                {formatCurrency(row.amount, cart?.currency_code)}
              </span>
            </div>
          ))}

          {/*
                Points come off AFTER GST, because that is what the credit line
                does: Medusa computes total = subtotal + tax - discount - credit
                lines. Placing this row anywhere above the GST rows would show
                the right total under an arithmetic that does not produce it.
              */}
          {loyaltyApplied && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-[#8283ae]">
                KUDLZ Points
                {/* Suppressed until the balance has loaded, so the row never
                        reads "0 used" beside a non-zero saving. */}
                {loyaltyPointsUsed > 0 && (
                  <span className="text-[#9d9ec0]">
                    {" "}
                    · {loyaltyPointsUsed} used
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold text-[#4f508d]">
                -{formatCurrency(loyaltyAmount, cart?.currency_code)}
              </span>
            </div>
          )}

          {/*
                The wallet, below the points and above the Total, in the order
                the two are applied. Like the points row it is a credit line
                Medusa has ALREADY subtracted from `total`, so leaving it out
                would make the column short by exactly this amount — which reads
                as a pricing bug rather than as a payment.

                Its own row rather than folded into the points row, even though
                both are credit lines, because they are not the same thing to a
                customer: one is a reward being spent and the other is their
                money leaving their balance.
              */}
          {/*
                A DEDUCTION, and only in credit-line mode.
        
                In payment mode the wallet is not subtracted from the total —
                the credit line is gone and `total` is the full figure — so a
                negative row here would make the column read short by the wallet
                amount. That case is shown BELOW the Total instead, as a payment
                against it, which is also how the order page and the admin
                describe it.
              */}
          {walletCreditAmount > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-[#8283ae]">Wallet</span>
              <span className="text-sm font-semibold text-[#4f508d]">
                -{formatCurrency(walletCreditAmount, cart?.currency_code)}
              </span>
            </div>
          )}

          <div className="mt-1 flex justify-between border-t border-kudlz-divider pt-3">
            <span className="text-base font-bold text-kudlz-primary">Total</span>
            <span className="text-lg font-bold text-kudlz-primary">
              {formatCurrency(cartTotal, cart?.currency_code)}
            </span>
          </div>

          {/*
                Payment mode: the wallet is settling the Total above rather than
                reducing it, so it is stated under the Total as what pays it.
                This is the same shape the order page and the Medusa admin will
                show once the order exists, which is the point — the customer
                should not see one arithmetic here and a different one on their
                order.
              */}
          {walletPaysInFull && (
            <div className="mt-3 flex items-center justify-between border-t border-kudlz-divider pt-3">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-kudlz-primary">
                <WalletIcon
                  className="h-4 w-4 text-kudlz-primary"
                  aria-hidden="true"
                />
                Paying from wallet
              </span>
              <span className="text-sm font-bold text-[#4f508d]">
                {formatCurrency(walletPaymentAmount, cart?.currency_code)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* The order is only placed from step 2 — on step 1 this sidebar is a
          running total, not a commitment. */}
      {step === 2 && (
        <div className="border-t border-kudlz-divider px-5 pb-5 pt-4">
          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={isLoading || cartEmpty}
            className="mt-4 flex h-[52px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-dark disabled:opacity-70"
          >
            {isLoading ? (
              <Spinner className="h-5 w-5 text-white" label="Placing order" />
            ) : /*
                   "Place Order" rather than "Complete & Place Order" when
                   nothing is left to pay. The longer label promises a payment
                   step that will not happen, and on the one order where the
                   customer is about to get everything for free from their own
                   balance, an unexpected extra step is the thing they are
                   watching for.
                 */
            paymentNeeded ? (
              "Complete & Place Order"
            ) : (
              "Place Order"
            )}
          </button>

          <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[12px] text-[#9d9ec0]">
            <Shield className="mt-px h-3 w-3 shrink-0" aria-hidden="true" />
            Secure checkout
          </p>
        </div>
      )}
    </div>
  )

  /** Cart, then Address, then Payment. Cart is behind us on both steps here. */
  const STEP_LABELS = ["Cart", "Address", "Payment"] as const

  return (
    <div className="bg-kudlz-bg">
      <header className="commerce-header kudlz-container">
        <p className="page-eyebrow">A little closer to their favourites</p>
        <h1 className="mt-2">Checkout</h1>
        <p className="max-w-[56ch] text-[16px] leading-relaxed text-[#4b4d70]">Your details, delivery and payment, all in one place.</p>
      </header>

      {/* ======================================================
          STEP STRIP
         ====================================================== */}

      <div className="commerce-steps border-b border-[#f2f3f8] bg-white">
        <div className="kudlz-container flex items-center justify-start gap-4 py-3.5 md:justify-end">

          <ol className="no-scrollbar flex items-center gap-2 overflow-x-auto text-[13.5px] font-semibold md:gap-3">
            {STEP_LABELS.map((label, index) => {
              /*
               * The cart is step 1 of the customer's journey but is a different
               * page, so this page's own `step` is offset by one to line up.
               */
              const position = index + 1
              const current = step + 1
              const done = position < current
              const active = position === current

              return (
                <li
                  key={label}
                  className="flex shrink-0 items-center gap-2 md:gap-3"
                >
                  {index > 0 && (
                    <span className="text-[#e3e4ed]" aria-hidden="true">
                      —
                    </span>
                  )}

                  <span
                    className={`flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? "text-[#7778a7]"
                        : done
                          ? "text-[#4f508d]"
                          : "text-[#9d9ec0]"
                    }`}
                    aria-current={active ? "step" : undefined}
                  >
                    {done ? (
                      <CheckCircle className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span>{position}.</span>
                    )}
                    {label}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <div className="kudlz-container pb-10">
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_352px] md:items-start md:gap-8 lg:gap-10">
          <div className="min-w-0 pt-5 md:pt-8">
            <ErrorBanner message={error} />

            {step === 1 ? (
              showAddressForm ? (
                <div className="mt-3">
                  <AddressForm
                    key={`${formFor}-${editingAddressId ?? "new"}`}
                    title={
                      formFor === "billing"
                        ? "Add Billing Address"
                        : editingAddressId ? "Edit Address" : "Add New Address"
                    }
                    values={form}
                    onChange={setForm}
                    onSubmit={handleSaveAddress}
                    submitLabel={formFor === "billing" ? "Save Billing Address" : "Save & Deliver Here"}
                    onCancel={
                      addresses.length > 0
                        ? () => {
                            setShowAddressForm(false)
                            setEditingAddressId(null)
                          }
                        : undefined
                    }
                    isSaving={isLoading}
                  />

                  <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-kudlz-coral bg-[#fff4e8] px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={whatsappOptIn}
                      onChange={(e) => handleWhatsappOptInChange(e.target.checked)}
                      className="h-5 w-5 shrink-0 accent-kudlz-coral"
                    />
                    <span className="text-[16px] font-bold leading-snug text-[#00025a]">
                      Send me a WhatsApp reminder
                    </span>
                  </label>
                </div>
              ) : (
                <div className="mt-3">
                  <h2 className="mb-3 text-base font-bold text-kudlz-primary">
                    Choose Delivery Address
                  </h2>

                  {loadingAddresses ? (
                    <div className="flex justify-center py-6">
                      <Spinner className="h-6 w-6 text-kudlz-primary" />
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {addresses.map((addr) => (
                        <li key={addr.id}>
                          <label
                            className={`flex cursor-pointer gap-3 rounded-[14px] border p-4 transition-colors ${
                              selectedAddressId === addr.id
                                ? "border-kudlz-coral bg-kudlz-coral-light"
                                : "border-kudlz-border bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="address"
                              className="sr-only"
                              checked={selectedAddressId === addr.id}
                              onChange={() => setSelectedAddressId(addr.id)}
                            />
                            <MapPin
                              className="mt-0.5 h-5 w-5 shrink-0 text-kudlz-primary"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                {/* The customer's own name for this address —
                                    the fastest way to tell two of them apart. */}
                                {addr.address_name && (
                                  <span className="rounded-full bg-kudlz-surface px-2.5 py-0.5 text-[12px] font-bold text-[#414284]">
                                    {addr.address_name}
                                  </span>
                                )}

                                <span className="text-[16px] font-semibold text-kudlz-primary">
                                  {addr.first_name} {addr.last_name}
                                </span>
                                {addr.is_default_shipping && (
                                  <span className="rounded bg-kudlz-surface px-1.5 py-0.5 text-[11px] font-extrabold text-kudlz-primary">
                                    DEFAULT
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block text-[14px] text-[#8283ae]">
                                {addr.address_1}, {addr.city} -{" "}
                                {addr.postal_code}
                              </span>
                              <span className="block text-[14px] text-[#8283ae]">
                                {addr.phone}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setForm(addressToForm(addr))
                                setEditingAddressId(addr.id)
                                setFormFor("delivery")
                                setShowAddressForm(true)
                              }}
                              className="flex shrink-0 items-start gap-1.5 self-start text-[14px] font-semibold text-[#3c3e81] hover:text-kudlz-primary"
                              aria-label={`Edit address ${addr.address_name || addr.address_1}`}
                            >
                              <Edit2 className="mt-0.5 h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setForm(emptyAddressForm)
                      setEditingAddressId(null)
                      setFormFor("delivery")
                      prefillName()
                      setShowAddressForm(true)
                    }}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-kudlz-primary bg-white text-[16px] font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-surface"
                  >
                    <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
                    Add New Address
                  </button>

                  {/* ==================================================
                      BILLING ADDRESS

                      The address the tax invoice is "Billed to". Ticked
                      by default, so most shoppers never think about it;
                      unticking lists their saved addresses again to pick
                      the one to bill, with Add for a new one (saved to
                      their address book like any other).
                     ================================================== */}
                  {addresses.length > 0 && (
                    <div className="mt-5 border-t border-kudlz-border pt-4">
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={billingSame}
                          onChange={(e) => setBillingSame(e.target.checked)}
                          className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-kudlz-primary"
                        />
                        <span className="text-[14.5px] font-bold text-kudlz-primary">
                          Billing address same as delivery address
                        </span>
                      </label>

                      {!billingSame && (
                        <div className="mt-4">
                          <h2 className="mb-3 text-base font-bold text-kudlz-primary">
                            Choose Billing Address
                          </h2>
                          <ul className="space-y-3">
                            {addresses.map((addr) => (
                              <li key={addr.id}>
                                <label
                                  className={`flex cursor-pointer gap-3 rounded-[14px] border p-4 transition-colors ${
                                    billingAddressId === addr.id
                                      ? "border-kudlz-coral bg-kudlz-coral-light"
                                      : "border-kudlz-border bg-white"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name="billing-address"
                                    className="sr-only"
                                    checked={billingAddressId === addr.id}
                                    onChange={() => setBillingAddressId(addr.id)}
                                  />
                                  <MapPin
                                    className="mt-0.5 h-5 w-5 shrink-0 text-kudlz-primary"
                                    aria-hidden="true"
                                  />
                                  <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2">
                                      {addr.address_name && (
                                        <span className="rounded-full bg-kudlz-surface px-2.5 py-0.5 text-[12px] font-bold text-[#414284]">
                                          {addr.address_name}
                                        </span>
                                      )}
                                      <span className="text-[16px] font-semibold text-kudlz-primary">
                                        {addr.first_name} {addr.last_name}
                                      </span>
                                    </span>
                                    <span className="mt-0.5 block text-[14px] text-[#8283ae]">
                                      {addr.address_1}, {addr.city} -{" "}
                                      {addr.postal_code}
                                    </span>
                                  </span>
                                </label>
                              </li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={() => {
                              setForm(emptyAddressForm)
                              setEditingAddressId(null)
                              setFormFor("billing")
                              prefillName()
                              setShowAddressForm(true)
                            }}
                            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-kudlz-primary bg-white text-[16px] font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-surface"
                          >
                            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
                            Add New Billing Address
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-kudlz-coral bg-[#fff4e8] px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={whatsappOptIn}
                      onChange={(e) => handleWhatsappOptInChange(e.target.checked)}
                      className="h-5 w-5 shrink-0 accent-kudlz-coral"
                    />
                    <span className="text-[16px] font-bold leading-snug text-[#00025a]">
                      Send me a WhatsApp reminder
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleContinueWithSelected}
                    disabled={isLoading || !selectedAddressId || (!billingSame && !billingAddress)}
                    className="checkout-actions mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-dark disabled:opacity-50"
                  >
                    {isLoading ? (
                      <Spinner className="h-5 w-5 text-white" />
                    ) : (
                      <>
                        Deliver to this Address
                        <ArrowRight
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </div>
              )
            ) : (
              /* ---- Step 2: shipping, payment, coupon ---- */
              <div className="mt-3">
                {/* ==================================================
                DELIVERY ADDRESS — ALREADY CHOSEN

                Restated rather than dropped: it is the single
                fact most worth re-reading before paying, and
                Change is the only way back to step 1 now that
                the old tab header is a progress strip.
               ================================================== */}

                {selectedAddress && (
                  <div className="mb-3 flex items-start justify-between gap-4 rounded-[16px] border border-[#e2e2ec] bg-kudlz-coral-light px-4 py-3.5 md:px-5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#4f508d]">
                        <CheckCircle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        Delivery Address
                        {/* Which of their addresses this is, when they named
                            it — the confirming detail on a collapsed row. */}
                        {selectedAddress.address_name && (
                          <span className="rounded-full bg-kudlz-surface px-2 py-0.5 text-[12px] font-bold text-[#414284]">
                            {selectedAddress.address_name}
                          </span>
                        )}
                      </p>

                      <p className="mt-1.5 text-[14px] leading-[1.6] text-[#414284]">
                        <span className="font-semibold text-kudlz-primary">
                          {selectedAddress.first_name}{" "}
                          {selectedAddress.last_name}
                        </span>
                        {selectedAddress.phone
                          ? ` · ${selectedAddress.phone}`
                          : ""}
                        <br />
                        {selectedAddress.address_1}, {selectedAddress.city} -{" "}
                        {selectedAddress.postal_code}
                      </p>

                      {/* Who the invoice is billed to, so it is checked before paying too. */}
                      <p className="mt-2 text-[13.5px] leading-[1.6] text-[#414284]">
                        <span className="font-bold text-[#4f508d]">Billing Address: </span>
                        {billingSame || !billingAddress || billingAddress.id === selectedAddress.id
                          ? "Same as delivery address"
                          : `${billingAddress.first_name} ${billingAddress.last_name}, ${billingAddress.address_1}, ${billingAddress.city} - ${billingAddress.postal_code}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="shrink-0 text-[13.5px] font-bold text-[#7778a7] transition-opacity hover:opacity-75"
                    >
                      Change
                    </button>
                  </div>
                )}

                {/* ==================================================
                    GST INVOICE

                    Directly under the delivery address, because the
                    two are read together: the GSTIN's state and the
                    delivery state decide whether the invoice is
                    raised as IGST or as CGST + SGST, and the field
                    warns when they disagree. Placing it here also
                    means it is answered before payment rather than
                    after, when the invoice is already determined.
                   ================================================== */}
                <GstInvoiceField
                  value={gstInvoice}
                  onChange={(details) => void applyGstInvoice(details)}
                  billingStateCode={billingAddress?.province ?? null}
                />

                {/* ==================================================
                DELIVERY OPTION

                Collapsed to a summary once chosen; Change opens
                the full list again. Only ever collapsed when
                there is genuinely something to collapse.
               ================================================== */}

                {/* ==================================================
                    DELIVERY OPTION

                    ONE MODE, AND NO WAY TO CHANGE IT. The store
                    offers Standard Delivery and nothing else, so
                    this is a statement of what will happen rather
                    than a choice to be made. The radio list and the
                    "Change" button that used to live here have been
                    removed: a picker with one entry is a decision
                    asked of the customer that the store has already
                    made for them.

                    `loadShipping` still attaches the first (and
                    only) option to the cart the moment the options
                    load, exactly as before, so `shipping_total` is
                    right in the summary on arrival. Nothing about
                    how the method reaches the cart has changed —
                    only whether it is presented as a question.

                    If a second shipping option is ever offered, the
                    picker needs to come back; it is in git history
                    at this spot.
                   ================================================== */}

                {selectedShipping ? (
                  <div className="mb-3 flex items-start gap-3 rounded-[16px] border border-[#e2e2ec] bg-kudlz-coral-light px-4 py-3.5 md:px-5">
                    <CheckCircle
                      className="mt-px h-4 w-4 shrink-0 text-[#4f508d]"
                      aria-hidden="true"
                    />

                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[#4f508d]">
                        Delivery Details
                      </p>

                      <p className="mt-1.5 text-[14px] text-[#414284]">
                        <span className="font-semibold text-kudlz-primary">
                          {selectedShipping.name}
                        </span>
                        {": "}
                        {isFreeDelivery
                          ? "Free"
                          : formatCurrency(
                              selectedShipping.amount,
                              cart?.currency_code,
                            )}
                        {/*
                          The arrival date, from the same serviceability lookup
                          the cart and the confirmation screen use — so all
                          three quote the same day. Omitted entirely when the
                          lookup has no answer for this pincode.
                        */}
                        {deliveryEta && (
                          <> · Arrives {formatEtaDate(deliveryEta)}</>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mb-3 rounded-kudlz-card border border-kudlz-border bg-white p-4 text-[14px] text-[#8283ae]">
                    {shippingOptions.length === 0
                      ? "No delivery is available for this address."
                      : "Working out delivery for this address…"}
                  </p>
                )}

                <h2 className="mb-3 mt-6 text-base font-bold text-kudlz-primary">
                  Payment Method
                </h2>
                {/*
              A fully covered order needs no payment method, and asking for one
              would block an order that cannot use it — Medusa completes such a
              cart with no payment session at all, and Razorpay refuses a ₹0
              order. So the whole section is replaced by a statement of the fact.

              Driven by `paymentNeeded`, i.e. by the cart total, rather than by
              "did the wallet cover it": the cart is the only thing on this page
              that knows what is actually owed, and coupons and points feed into
              the same figure.
            */}
                {!paymentNeeded ? (
                  <div className="flex items-center gap-3 rounded-kudlz-card border border-[#d6d6e4] bg-[#f2f3f8] p-4">
                    {walletPaysInFull ? (
                      <WalletIcon
                        className="h-5 w-5 shrink-0 text-[#4f508d]"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle
                        className="h-5 w-5 shrink-0 text-[#4f508d]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      {/*
                    Two genuinely different situations, named differently.
                    
                    "Paying from your wallet" is a real payment method and the
                    order will record it as one. "No payment needed" is a ₹0
                    order that points covered, where nothing is charged to
                    anything. Calling the first one "no payment needed" would
                    tell a customer their money was not being taken.
                  */}
                      {walletPaysInFull ? (
                        <>
                          <span className="block text-[16px] font-semibold text-kudlz-primary">
                            Paying from your wallet
                          </span>
                          <span className="block text-[14px] text-[#8283ae]">
                            {formatCurrency(
                              walletPaymentAmount,
                              cart?.currency_code,
                            )}{" "}
                            comes out of your balance
                            {wallet
                              ? `, leaving ${formatCurrency(
                                  Math.max(
                                    0,
                                    wallet.balance - walletPaymentAmount,
                                  ),
                                  cart?.currency_code,
                                )}`
                              : ""}
                            . No card needed.
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="block text-[16px] font-semibold text-kudlz-primary">
                            No payment needed
                          </span>
                          <span className="block text-[14px] text-[#8283ae]">
                            {loyaltyApplied
                              ? "This order is covered in full by your points. Just place the order."
                              : "Nothing to pay on this order. Just place the order."}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                ) : providers.length === 0 && !providersLoaded ? (
                  <div className="flex items-center gap-3 rounded-kudlz-card border border-kudlz-border bg-white p-4">
                    <Spinner
                      className="h-4 w-4 text-[#9d9ec0]"
                      label="Loading payment methods"
                    />
                    <span className="text-[14px] text-[#8283ae]">
                      Loading payment methods…
                    </span>
                  </div>
                ) : providers.length === 0 ? (
                  /*
                   * Settled, and there is nothing to pay with. Named plainly rather
                   * than left as a spinner: the order genuinely cannot be completed,
                   * and the customer should be told that instead of watching a
                   * loader that will never resolve. The cause is always
                   * configuration — no Razorpay credentials on the backend, so the
                   * module is never registered and the region offers nothing this
                   * storefront will accept.
                   */
                  <div className="rounded-kudlz-card border border-[#d8d9e6] bg-[#f2f3f8] p-4">
                    <p className="flex items-center gap-2 text-[15px] font-bold text-[#a64d43]">
                      <AlertCircle
                        className="h-[18px] w-[18px] shrink-0"
                        aria-hidden="true"
                      />
                      No payment method available
                    </p>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#8283ae]">
                      Online payment is not configured for this store yet, so
                      this order cannot be completed. Your cart is saved —
                      please try again later or contact us and we will help you
                      place it.
                    </p>
                    <Link
                      href="/contact"
                      className="mt-3 inline-flex text-[13.5px] font-bold text-[#7778a7] underline underline-offset-2"
                    >
                      Contact support
                    </Link>
                  </div>
                ) : (
                  /*
                   * One tile per Razorpay tab rather than one tile per
                   * provider — there is still only one provider
                   * (`providers[0]`), so every tile selects it; what differs
                   * is `selectedPaymentMethod`, which Checkout uses to open
                   * straight to that tab instead of making the customer
                   * choose again inside Razorpay's own modal.
                   */
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        { id: "upi", label: "UPI", hint: "Pay via any UPI app", Icon: Smartphone },
                        { id: "card", label: "Cards", hint: "Credit or debit card", Icon: CreditCard },
                        { id: "netbanking", label: "Netbanking", hint: "Pay via your bank", Icon: Landmark },
                        { id: "wallet", label: "Wallets", hint: "Paytm, Mobikwik & more", Icon: WalletIcon },
                      ] as const
                    ).map(({ id, label, hint, Icon }) => {
                      const selected =
                        selectedProvider === providers[0] &&
                        selectedPaymentMethod === id
                      return (
                        <li key={id}>
                          <label
                            className={`flex cursor-pointer items-center gap-3 rounded-[14px] border p-4 transition-colors ${
                              selected
                                ? "border-kudlz-coral bg-kudlz-coral-light"
                                : "border-kudlz-border bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="payment-method"
                              className="sr-only"
                              checked={selected}
                              onChange={() => {
                                setSelectedProvider(providers[0])
                                setSelectedPaymentMethod(id)
                              }}
                            />
                            <Icon
                              className={`h-5 w-5 shrink-0 ${
                                selected ? "text-[#7778a7]" : "text-[#9d9ec0]"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[16px] font-semibold text-kudlz-primary">
                                {label}
                              </span>
                              <span className="block text-[14px] text-[#8283ae]">
                                {hint}
                              </span>
                            </span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {/* ---- Subscribe & Save: auto-pay for future deliveries ---- */}
                {hasSubscription && subscriptionPlan && (
                  <div className="mt-5 rounded-[14px] border border-[#dcdce8] bg-[#f2f3f8] p-4">
                    <p className="flex items-center gap-2 text-[16px] font-bold text-kudlz-primary">
                      <RefreshCw className="h-4 w-4 text-kudlz-coral" aria-hidden="true" />
                      Subscription order
                    </p>

                    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
                      <dt className="text-[#8283ae]">Recurring charge</dt>
                      <dd className="font-semibold text-kudlz-primary">{frequencyLabel(subscriptionPlan.frequency_days)}</dd>
                      <dt className="text-[#8283ae]">Subscription discount</dt>
                      <dd className="font-semibold text-kudlz-primary">{subscriptionPlan.discount_percent}%</dd>
                      <dt className="text-[#8283ae]">Next order date</dt>
                      <dd className="font-semibold text-kudlz-primary">
                        {formatIstNumericDate(estimatedNextOrderDate(subscriptionPlan.frequency_days))}
                      </dd>
                    </dl>

                    {paymentNeeded ? (
                      <>
                        <p className="mt-4 text-[14px] font-semibold text-kudlz-primary">
                          How should future deliveries be paid?
                        </p>
                        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                          {(
                            [
                              { id: "upi", label: "UPI Autopay", hint: "Approve once in your UPI app", Icon: Smartphone },
                              { id: "card", label: "Card", hint: "Credit or debit card auto-pay", Icon: CreditCard },
                            ] as const
                          ).map(({ id, label, hint, Icon }) => {
                            const selected = autopayMethod === id
                            return (
                              <label
                                key={id}
                                className={`flex cursor-pointer items-center gap-3 rounded-[12px] border p-3 transition-colors ${
                                  selected ? "border-kudlz-coral bg-kudlz-coral-light" : "border-kudlz-border bg-white"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="autopay-method"
                                  className="sr-only"
                                  checked={selected}
                                  onChange={() => setAutopayMethod(id)}
                                />
                                <Icon
                                  className={`h-5 w-5 shrink-0 ${selected ? "text-[#7778a7]" : "text-[#9d9ec0]"}`}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0">
                                  <span className="block text-[15px] font-semibold text-kudlz-primary">{label}</span>
                                  <span className="block text-[13px] text-[#8283ae]">{hint}</span>
                                </span>
                              </label>
                            )
                          })}
                        </div>

                        {mandatePreview?.within_limit === false ? (
                          <p className="mt-3 text-[13.5px] font-semibold text-[#a64d43]">
                            Each delivery would cost more than the auto-pay limit allows. Reduce the subscription
                            quantity, or buy some items as one-time purchases.
                          </p>
                        ) : (
                          <label className="mt-4 flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={autopayConsent}
                              onChange={(e) => setAutopayConsent(e.target.checked)}
                              disabled={!mandatePreview?.max_amount}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-kudlz-coral"
                            />
                            <span className="text-[13.5px] leading-[1.6] text-[#454787]">
                              {mandatePreview?.max_amount ? (
                                <>
                                  You authorize Kudlz to charge up to{" "}
                                  <strong className="text-kudlz-primary">
                                    {formatCurrency(mandatePreview.max_amount, cart?.currency_code)}
                                  </strong>{" "}
                                  per order via {paymentMethodLabel(autopayMethod)}, every{" "}
                                  {frequencyPeriod(subscriptionPlan.frequency_days)}, for your Subscribe &amp; Save items. Each
                                  order is charged at the item&apos;s price on that day less your{" "}
                                  {subscriptionPlan.discount_percent}% discount, plus delivery. Your bank or UPI app
                                  will notify you before every debit, and you can skip, change or cancel from My
                                  Account until each order&apos;s payment is requested.
                                </>
                              ) : (
                                "Working out your auto-pay limit…"
                              )}
                            </span>
                          </label>
                        )}
                      </>
                    ) : null}
                  </div>
                )}

                <ErrorBanner message={subscriptionHardBlocker} />

                {paymentNeeded && selectedProvider?.includes("razorpay") && (
                  <p className="mt-2 flex items-start gap-1.5 text-[12px] text-[#9d9ec0]">
                    <Shield
                      className="mt-px h-3 w-3 shrink-0"
                      aria-hidden="true"
                    />
                    Card details are entered on Razorpay and never reach this
                    site.
                  </p>
                )}

                {/* ---- Coupon ---- */}
                <h2 className="mb-3 mt-6 text-base font-bold text-kudlz-primary">
                  Coupon
                </h2>

                {appliedCoupon ? (
                  <div className="flex items-center gap-3 rounded-kudlz-card border border-[#d6d6e4] bg-[#f2f3f8] p-4">
                    <CheckCircle
                      className="h-[18px] w-[18px] shrink-0 text-[#4f508d]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-kudlz-primary">
                        {appliedCoupon}
                      </span>
                      <span className="block text-[14px] text-[#8283ae]">
                        {discountTotal > 0
                          ? `You saved ${formatCurrency(discountTotal, cart?.currency_code)}`
                          : "Coupon applied"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      disabled={couponLoading}
                      className="shrink-0 text-[14px] font-semibold text-[#8283ae] underline"
                    >
                      {couponLoading ? "Removing…" : "Remove"}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        className={fieldClass}
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase())
                          setCouponError(null)
                        }}
                        placeholder="Enter coupon code"
                        autoCapitalize="characters"
                        autoCorrect="off"
                        spellCheck={false}
                        disabled={couponLoading}
                        aria-label="Coupon code"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={!couponCode.trim() || couponLoading}
                        className="h-[50px] shrink-0 rounded-xl bg-kudlz-primary px-6 text-[16px] font-bold text-white transition-colors hover:bg-kudlz-dark disabled:opacity-50"
                      >
                        {couponLoading ? (
                          <Spinner className="h-5 w-5 text-white" />
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>
                    <ErrorBanner message={couponError} />
                  </>
                )}

                {/* Swiggy-style entry point into the full coupon list. */}
                <button
                  type="button"
                  onClick={openCouponSheet}
                  className="mt-3 flex w-full items-center gap-2 rounded-xl border border-dashed border-kudlz-primary bg-kudlz-surface px-3.5 py-3 text-left transition-colors hover:bg-[#e3e3ed]"
                >
                  <Tag
                    className="h-4 w-4 shrink-0 text-kudlz-primary"
                    aria-hidden="true"
                  />
                  <span className="flex-1">
                    <span className="block text-[14px] font-bold text-kudlz-primary">
                      View all coupons
                    </span>
                    <span className="block text-[12px] text-[#8283ae]">
                      See every offer you can use on this order
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-kudlz-primary"
                    aria-hidden="true"
                  />
                </button>

                {/*
              Automatic promotions are shown for transparency but never with a
              Remove control — Medusa re-applies them instantly, so a Remove
              button here would simply appear broken.
            */}
                {autoPromotions.length > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#f2f3f8] px-3.5 py-3">
                    <CheckCircle
                      className="mt-px h-4 w-4 shrink-0 text-[#4f508d]"
                      aria-hidden="true"
                    />
                    <p className="text-[13px] text-[#8283ae]">
                      <span className="font-semibold text-kudlz-primary">
                        {autoPromotions.map((p) => p.code).join(", ")}
                      </span>{" "}
                      applied automatically by the store.
                    </p>
                  </div>
                )}

                {/*
              Wallet and points are grouped under one heading because neither is
              a payment METHOD — they are balances applied against the order
              before one is needed. Listing them beside Razorpay as if they were
              alternatives is what the reference design does and what this
              storefront cannot honestly do.

              The heading sits OUTSIDE both blocks so it is not owned by
              whichever of them happens to render — it used to live inside the
              wallet block, so a customer with an empty wallet got the points
              switch under no heading at all.
            */}
                {(wallet || loyalty) && (
                  <h2 className="mb-3 mt-6 text-base font-bold text-kudlz-primary">
                    Apply your savings
                  </h2>
                )}

                {/* ---- Wallet ---- */}
                {/*
              Placed ABOVE the points switch, matching the account page, because
              this is the customer's own money and it is the balance most likely
              to decide how they pay. It is also the one that can make the
              payment section below disappear, so seeing it first makes that
              cause and effect legible rather than surprising.

              SHOWN EVEN WHEN THE BALANCE IS ZERO. It used to be hidden unless
              there was money in it, on the reasoning that a toggle which cannot
              be moved is noise. That turned out to be the wrong call in
              practice: the wallet then never appeared for anybody who had not
              already topped up, so a customer had no way to learn from the
              checkout that the wallet exists, and the section read as if the
              store had simply lost it. An empty wallet now renders with its
              toggle disabled and a link to add money.

              The one thing still required is that the wallet module answered at
              all — `wallet` being null means the backend has no wallet for this
              customer, and inventing a row for a feature that is not deployed
              would be worse than omitting it.
            */}
                {wallet && (
                  <>
                    <p className="mb-3 -mt-2 text-[13.5px] text-[#8283ae]">
                      KUDLZ Wallet
                    </p>

                    <div
                      className={`rounded-kudlz-card border p-4 ${
                        walletApplied
                          ? "border-[#d6d6e4] bg-[#f2f3f8]"
                          : "border-kudlz-border bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kudlz-surface">
                          <WalletIcon
                            className="h-[18px] w-[18px] text-kudlz-primary"
                            aria-hidden="true"
                          />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-kudlz-primary">
                            Pay from my wallet
                          </span>
                          {/*
                            The empty case is its own sentence rather than
                            "₹0.00 available", which reads like a fault. It
                            names what the wallet is for, since a customer
                            meeting it here may never have seen one.
                          */}
                          <span className="block text-[14px] text-[#8283ae]">
                            {wallet.balance_paise <= 0 && !walletApplied
                              ? "No money in your wallet yet, top it up and pay in one tap next time"
                              : walletApplied
                                ? /*
                                   * "Covers this order in full" is worth saying
                                   * explicitly rather than leaving the customer
                                   * to notice the payment section has gone.
                                   */
                                  !paymentNeeded
                                  ? `${formatCurrency(walletAmount, cart?.currency_code)}, covers this order in full`
                                  : `${formatCurrency(walletAmount, cart?.currency_code)} off this order · ${formatCurrency(wallet.available - walletAmount > 0 ? wallet.available - walletAmount : 0, cart?.currency_code)} left`
                                : walletCoversOrder
                                  ? `${formatCurrency(wallet.balance, cart?.currency_code)} available, enough to cover this order`
                                  : `${formatCurrency(wallet.balance, cart?.currency_code)} available · ${formatCurrency(walletWorthOnThisOrder, cart?.currency_code)} of it can go on this order`}
                          </span>
                        </span>

                        {/*
                      A real checkbox under the switch, rather than a styled div
                      with a click handler: reachable by keyboard, with a focus
                      ring, and announced correctly without any ARIA of our own.
                      Same control as the points switch below.
                    */}
                        <label
                          className={`relative inline-flex shrink-0 items-center ${
                            walletBusy ? "cursor-wait" : "cursor-pointer"
                          }`}
                        >
                          <span className="sr-only">
                            Pay for this order from my wallet
                          </span>
                          <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={walletApplied}
                            disabled={
                              walletBusy ||
                              /*
                               * Nothing available to spend, or nothing left to pay.
                               * The second case is reachable when points already
                               * cover the order, and disabling is kinder than
                               * letting the tap fail with "already fully covered".
                               */
                              (!walletApplied &&
                                (wallet.available_paise <= 0 ||
                                  walletWorthOnThisOrder <= 0))
                            }
                            onChange={handleToggleWallet}
                          />
                          <span className="h-6 w-11 rounded-full bg-[#e3e4ed] transition-colors peer-checked:bg-[#4f508d] peer-disabled:opacity-50 peer-focus-visible:ring-2 peer-focus-visible:ring-kudlz-primary peer-focus-visible:ring-offset-2" />
                          <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                        </label>
                      </div>

                      {walletBusy && (
                        <p className="mt-3 flex items-center gap-2 text-[13px] text-[#8283ae]">
                          <Spinner className="h-3.5 w-3.5 text-kudlz-primary" />
                          Updating your total…
                        </p>
                      )}

                      {/*
                    Only worth saying when it is the reason the toggle will not
                    move — otherwise it invites a question nobody asked. The
                    wording names the cause, because a customer who topped up
                    ten minutes ago and sees less than they expect will assume
                    the money went missing rather than that their own other tab
                    is holding it.
                  */}
                      {/*
                        The way out of an empty wallet. Opens in a new tab so a
                        half-finished checkout is not abandoned to go and top
                        up — the cart, the address and the coupon on this screen
                        all survive.
                      */}
                      {wallet.balance_paise <= 0 && !walletApplied && (
                        <Link
                          href="/profile/wallet"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#7778a7] transition-opacity hover:opacity-75"
                        >
                          Add money to your wallet
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      )}

                      {!walletApplied && wallet.reserved_paise > 0 && (
                        <p className="mt-3 text-[13px] text-[#8283ae]">
                          {formatCurrency(wallet.reserved, cart?.currency_code)}{" "}
                          of your balance is being used for another order you
                          have open.
                        </p>
                      )}
                    </div>

                    <ErrorBanner message={walletError} />
                  </>
                )}

                {/* ---- Loyalty points ---- */}
                {/*
              Hidden entirely for a customer with no points and none applied:
              a switch that cannot be moved is noise on the busiest screen in
              the app. A customer who HAS points but not enough still sees it,
              disabled, with the shortfall spelled out — knowing the program
              exists is the point.
            */}
                {loyalty && (loyalty.balance > 0 || loyaltyApplied) && (
                  <>
                    <p className="mb-3 mt-5 text-[13.5px] text-[#8283ae]">
                      KUDLZ Points
                    </p>

                    <div
                      className={`rounded-kudlz-card border p-4 ${
                        loyaltyApplied
                          ? "border-[#d6d6e4] bg-[#f2f3f8]"
                          : "border-kudlz-border bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kudlz-surface">
                          <Sparkles
                            className="h-[18px] w-[18px] text-kudlz-primary"
                            aria-hidden="true"
                          />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-kudlz-primary">
                            Use my {loyalty.balance} points
                          </span>
                          <span className="block text-[14px] text-[#8283ae]">
                            {loyaltyApplied
                              ? loyaltyPointsUsed > 0
                                ? `${loyaltyPointsUsed} points off this order, you save ${formatCurrency(loyaltyAmount, cart?.currency_code)}`
                                : /* Balance still loading: state the saving, which is
                               read straight off the cart and always known. */
                                  `You save ${formatCurrency(loyaltyAmount, cart?.currency_code)} on this order`
                              : loyalty.available_points >= loyalty.min_points
                                ? `Worth up to ${formatCurrency(loyaltyWorthOnThisOrder, cart?.currency_code)} on this order`
                                : `You need ${loyalty.min_points} points to use them: ${loyalty.min_points - loyalty.available_points} to go`}
                          </span>
                        </span>

                        {/*
                      A real checkbox under the switch, rather than a styled div
                      with a click handler: it is reachable by keyboard, has a
                      focus ring, and is announced correctly without any ARIA of
                      our own.
                    */}
                        <label
                          className={`relative inline-flex shrink-0 items-center ${
                            loyaltyBusy ? "cursor-wait" : "cursor-pointer"
                          }`}
                        >
                          <span className="sr-only">
                            Use my loyalty points on this order
                          </span>
                          <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={loyaltyApplied}
                            disabled={
                              loyaltyBusy ||
                              (!loyaltyApplied &&
                                loyalty.available_points < loyalty.min_points)
                            }
                            onChange={handleToggleLoyalty}
                          />
                          <span className="h-6 w-11 rounded-full bg-[#e3e4ed] transition-colors peer-checked:bg-[#4f508d] peer-disabled:opacity-50 peer-focus-visible:ring-2 peer-focus-visible:ring-kudlz-primary peer-focus-visible:ring-offset-2" />
                          <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                        </label>
                      </div>

                      {loyaltyBusy && (
                        <p className="mt-3 flex items-center gap-2 text-[13px] text-[#8283ae]">
                          <Spinner className="h-3.5 w-3.5 text-kudlz-primary" />
                          Updating your total…
                        </p>
                      )}

                      {/*
                    Only worth saying when it is the reason the switch will not
                    move — otherwise it invites a question nobody asked.
                  */}
                      {!loyaltyApplied && loyalty.reserved_points > 0 && (
                        <p className="mt-3 text-[13px] text-[#8283ae]">
                          {loyalty.reserved_points} of your points are applied
                          to another order you have open.
                        </p>
                      )}
                    </div>

                    <ErrorBanner message={loyaltyError} />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isLoading}
                  className="mt-3 h-[50px] w-full rounded-xl border border-[#e3e4ed] bg-white text-base font-semibold text-[#414284]"
                >
                  Back to Address
                </button>
              </div>
            )}
          </div>

          {/* ==================================================
              SUMMARY SIDEBAR

              Stacks under the flow on a phone, where it is the
              last thing before Place Order — the same order the
              page had before the sidebar existed.
             ================================================== */}

          <aside className="pb-4 pt-5 md:sticky md:top-[180px] md:pt-8">
            {orderSummary}
            <TrustStrip className="mt-4 justify-center px-1" />
          </aside>
        </div>
      </div>

      <CouponSheet
        open={sheetOpen}
        coupons={coupons}
        isLoading={couponsLoading}
        currencyCode={cart?.currency_code}
        busyCode={busyCode}
        onApply={sheetApply}
        onRemove={sheetRemove}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  )
}
