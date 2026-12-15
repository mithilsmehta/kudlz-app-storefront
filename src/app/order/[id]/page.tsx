"use client"

// h1-check: expected 3 (loading, not-found and the loaded order are separate
// returns and never render together)

/**
 * Order Details — port of apps/mobile-ios/app/order/[id].tsx, including the
 * four-step progress tracker driven off fulfillment_status / payment_status.
 */

import Link from "next/link"
import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import {
  ShoppingBag,
  CreditCard,
  Truck,
  CheckCircle,
  XCircle,
  AlertCircle,
  Package,
  Wallet,

  FileText,
  RefreshCw,
} from "@/components/icons"
import {
  Order,
  OrderTracking,
  OrderWallet,
  type CancellationRefund,
  type RefundDestination,
  cancelOrder,
  downloadOrderInvoice,
  getOrderById,
  getOrderTracking,
  getOrderWallet,
  subscriptionOfLine,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { buildGstRows, itemDiscountSubtotal } from "@/lib/gst"
import { formatOrderReference } from "@/lib/order-reference"
import { shipmentStatusLabel } from "@/lib/orderStatus"
import { useRequireAuth } from "@/lib/useRequireAuth"
import ProductImage from "@/components/ProductImage"
import ScreenHeader from "@/components/ScreenHeader"
import CancelOrderDialog from "@/components/CancelOrderDialog"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import OrderFeedbackPrompt from "@/components/order/OrderFeedbackPrompt"
import OrderItemReview from "@/components/order/OrderItemReview"
import { frequencyPeriod } from "@/lib/subscriptions"
import { reviewerDisplayName } from "@/lib/reviews"

const STEPS = [
  { key: "placed", label: "Order Placed", Icon: ShoppingBag },
  { key: "confirmed", label: "Payment Confirmed", Icon: CreditCard },
  { key: "shipped", label: "Shipped", Icon: Truck },
  { key: "delivered", label: "Delivered", Icon: CheckCircle },
]

const getCurrentStep = (order: Order): number => {
  const fulfillment = order.fulfillment_status || "not_fulfilled"
  if (["delivered", "partially_delivered"].includes(fulfillment)) return 3
  if (["shipped", "partially_shipped"].includes(fulfillment)) return 2
  const payment = order.payment_status || "not_paid"
  if (["authorized", "captured", "partially_captured"].includes(payment)) return 1
  return 0
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return ""
  return new Date(dateStr).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** The parts of an address that make it a different place, to tell billing apart from delivery. */
const addressKey = (a: any) =>
  [a?.first_name, a?.last_name, a?.address_1, a?.city, a?.postal_code].map((v) => String(v ?? "").trim().toLowerCase()).join("|")

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const id = params?.id
  const hasFeedbackToken = !!searchParams.get("feedback_token")
  const { user, isReady } = useRequireAuth()

  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [downloadingInvoice, setDownloadingInvoice] = useState(false)

  const [orderWallet, setOrderWallet] = useState<OrderWallet | null>(null)
  const [refund, setRefund] = useState<CancellationRefund | null>(null)

  /*
   * Courier tracking, loaded alongside the order.
   *
   * Null covers two different things and the page treats them the same on
   * purpose: the request failed, or tracking is not configured. Neither is worth
   * showing a customer an error over — the order itself still renders, and the
   * synthetic step tracker above still tells them roughly where things are.
   */
  const [tracking, setTracking] = useState<OrderTracking | null>(null)

  useEffect(() => {
    if (!id || !isReady) return
    let cancelled = false
    /*
     * Both together. The wallet lookup returns zeroes rather than failing for an
     * order that never used it, so pairing them costs one request and removes a
     * second loading state from the page.
     */
    Promise.all([getOrderById(id), getOrderWallet(id), getOrderTracking(id)]).then(
      ([data, walletData, trackingData]) => {
        if (cancelled) return
        setOrder(data)
        setOrderWallet(walletData)
        setTracking(trackingData)
        setIsLoading(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [id, isReady])

  const DISPATCHED = [
    "shipped",
    "partially_shipped",
    "delivered",
    "partially_delivered",
  ]
  /*
   * Both halves must agree, and they know different things.
   *
   * `fulfillment_status` is Medusa's view and moves only when a shipment is
   * recorded against the order. `tracking.actions.can_cancel` is the courier's
   * view, computed from the Shiprocket status: cancellable while the parcel is
   * still on our shelf, not once a courier has physically taken it.
   *
   * The gap between them is real. A parcel can be collected minutes before the
   * status webhook arrives, so Medusa can still say "fulfilled" while the parcel
   * is already on a van. Requiring both to allow it means the button disappears
   * on the FIRST signal either way, which is the right direction to be wrong in:
   * hiding it early shows a customer a support link, whereas offering it late
   * produces a cancellation the backend then refuses.
   *
   * When tracking is unavailable this falls back to Medusa's check alone, which
   * is the behavior that shipped before any of this existed.
   */
  const canCancel =
    !!order &&
    order.status !== "canceled" &&
    !DISPATCHED.includes(order.fulfillment_status ?? "not_fulfilled") &&
    (tracking?.actions.can_cancel ?? true)

  const hasCapturedPayment =
    order?.payment_status === "captured" ||
    order?.payment_status === "partially_captured"

  const handleCancel = async (refundTo: RefundDestination) => {
    if (!order) return
    setCancelling(true)
    setCancelError(null)
    try {
      const result = await cancelOrder(order.id, refundTo)
      setRefund(result.refund)
      setConfirmCancel(false)
      const fresh = await getOrderById(order.id)
      if (fresh) setOrder(fresh)
    } catch (e: any) {
      setCancelError(e?.message || "This order could not be cancelled.")
    } finally {
      setCancelling(false)
    }
  }

  const handleInvoiceDownload = async () => {
    if (!order) return
    setDownloadingInvoice(true)
    setCancelError(null)
    try {
      await downloadOrderInvoice(order.id)
    } catch (error: any) {
      setCancelError(error?.message || "The invoice could not be downloaded.")
    } finally {
      setDownloadingInvoice(false)
    }
  }

  /* One ScreenHeader for the loading, not-found and main branches, so the page
     always has exactly one h1 rather than one per branch. */
  if (!isReady || isLoading) {
    return (
      <div>
        <ScreenHeader title="Order Details" fallbackHref="/orders" />
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading order" />
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div>
        <ScreenHeader title="Order Details" fallbackHref="/orders" />
        <div className="flex flex-col items-center gap-3 py-16">
          <AlertCircle className="h-10 w-10 text-kudlz-hairline" aria-hidden="true" />
          <p className="text-[16px] text-kudlz-muted">Order not found</p>
        </div>
      </div>
    )
  }

  const isCanceled = order.status === "canceled"
  const currentStep = getCurrentStep(order)

  const orderShippingSubtotal = Math.max(
    0,
    (order.shipping_subtotal ?? order.shipping_total ?? 0) -
      (order.shipping_discount_total ?? 0)
  )
  const orderItemSubtotal =
    order.item_subtotal ??
    order.item_total ??
    Math.max(0, order.total - orderShippingSubtotal)
  const orderOriginalItemSubtotal = order.original_item_subtotal ?? orderItemSubtotal
  const orderItemDiscountTotal = itemDiscountSubtotal(order.items)

  const gstRows = buildGstRows({
    items: order.items,
    shippingMethods: order.shipping_methods,
    taxTotal: order.tax_total,
  })

  const orderCreditTotal = order.credit_line_total ?? 0
  const orderDiscountPercent =
    orderOriginalItemSubtotal > 0 && orderItemDiscountTotal > 0
      ? Math.round((orderItemDiscountTotal / orderOriginalItemSubtotal) * 100)
      : null

  const orderWalletAmount = orderWallet?.spent ?? 0
  const walletAsCreditLine =
    orderWallet?.mode === "credit_line" ? orderWalletAmount : 0
  const walletAsPayment =
    orderWallet?.mode === "payment" ? orderWalletAmount : 0

  const orderLoyaltyAmount = Math.max(0, orderCreditTotal - walletAsCreditLine)
  const orderPaidTotal = order.total

  return (
    <div>
      <ScreenHeader title="Order Details" fallbackHref="/orders" />

      <div className="mx-auto max-w-3xl p-4 md:px-6 md:pb-16">
        <div className="mb-4">
          <p className="text-xl font-bold text-kudlz-ink">
            {formatOrderReference(order)}
          </p>
          <p className="mt-0.5 text-[14px] text-kudlz-muted">
            Placed on {formatDate(order.created_at)}
          </p>
        </div>

        {isCanceled ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5">
            <div className="flex items-center gap-2">
              <XCircle
                className="h-5 w-5 shrink-0 text-kudlz-danger"
                aria-hidden="true"
              />
              <p className="text-sm font-bold text-kudlz-danger">
                This order was canceled
              </p>
            </div>

            {refund && (refund.to_wallet > 0 || refund.to_original > 0) && (
              <p className="mt-2 pl-7 text-[14px] text-kudlz-body">
                {refund.to_wallet > 0 && (
                  <>
                    {formatCurrency(refund.to_wallet, order.currency_code)} is in
                    your wallet now.
                  </>
                )}
                {refund.to_wallet > 0 && refund.to_original > 0 && " "}
                {refund.to_original > 0 && (
                  <>
                    {formatCurrency(refund.to_original, order.currency_code)} is
                    on its way back to your original payment method, usually
                    within 5–7 working days.
                  </>
                )}
              </p>
            )}
          </div>
        ) : (
          <ol className="mb-4 rounded-kudlz-card border border-kudlz-border bg-white p-5">
            {STEPS.map((step, index) => {
              const isDone = index <= currentStep
              const isLast = index === STEPS.length - 1
              return (
                <li key={step.key} className="flex">
                  <div className="flex w-8 flex-col items-center">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isDone ? "bg-kudlz-primary" : "bg-kudlz-border"
                      }`}
                    >
                      <step.Icon
                        className={`h-3.5 w-3.5 ${
                          isDone ? "text-white" : "text-kudlz-faint"
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                    {!isLast && (
                      <span
                        className={`min-h-[28px] w-0.5 flex-1 ${
                          index < currentStep
                            ? "bg-kudlz-primary"
                            : "bg-kudlz-border"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className={`ml-3.5 flex-1 ${isLast ? "" : "pb-6"}`}>
                    <p
                      className={`mt-0.5 text-[16px] font-semibold ${
                        isDone ? "text-kudlz-ink" : "text-kudlz-faint"
                      }`}
                    >
                      {step.label}
                    </p>
                    {index === currentStep && (
                      <p className="mt-0.5 text-xs font-semibold text-kudlz-primary">
                        Current status
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        {/*
          * Courier tracking.
          *
          * Sits below the step tracker rather than replacing it. The two answer
          * different questions: the tracker is the ORDER's lifecycle, which
          * exists from the moment it is placed, while this is the PARCEL's, which
          * only exists once someone has packed it. Removing the tracker would
          * leave a freshly placed order with nothing at all to show.
          *
          * Rendered only once a shipment exists. Before that the tracker's own
          * "Order Placed / Payment Confirmed" steps already say where things are,
          * and an empty panel repeating it would be noise — except when the order
          * is cancelled, where a waiting message would be actively wrong.
          */}
        {tracking && order.status !== "canceled" && (
          <section className="mb-4 rounded-kudlz-card border border-kudlz-border bg-white p-4">
            <h2 className="mb-3 text-[16px] font-bold text-kudlz-ink">
              Delivery
            </h2>

            {!tracking.has_shipment ? (
              <div className="flex items-start gap-3">
                <Package
                  className="mt-0.5 h-4 w-4 shrink-0 text-kudlz-faint"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[16px] font-semibold text-kudlz-ink">
                    Preparing your order
                  </p>
                  <p className="mt-0.5 text-xs text-kudlz-faint">
                    We&apos;ll share tracking details as soon as it leaves our
                    warehouse.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-4">
                {tracking.shipments.map((shipment, index) => (
                  <li
                    key={shipment.awb_code ?? index}
                    className="flex items-start gap-3"
                  >
                    <Truck
                      className="mt-0.5 h-4 w-4 shrink-0 text-kudlz-primary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold text-kudlz-ink">
                        {shipmentStatusLabel(shipment.status)}
                      </p>

                      {shipment.courier_name && (
                        <p className="mt-0.5 text-xs text-kudlz-faint">
                          {shipment.courier_name}
                          {shipment.awb_code ? ` · ${shipment.awb_code}` : ""}
                        </p>
                      )}

                      {/*
                        * Shown only before the parcel moves. Once it is in
                        * transit the scheduled pickup date is history, and
                        * leaving it up reads as a delivery estimate, which it
                        * very much is not.
                        */}
                      {shipment.pickup_scheduled_date &&
                        !shipment.awb_code && (
                          <p className="mt-0.5 text-xs text-kudlz-faint">
                            Pickup scheduled for{" "}
                            {shipment.pickup_scheduled_date}
                          </p>
                        )}

                      {shipment.tracking_url && (
                        <a
                          href={shipment.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-block text-xs font-semibold text-kudlz-primary underline"
                        >
                          Track this parcel
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/*
              * Return shipments, listed separately so a reverse AWB is never
              * mistaken for a forward one — they look identical otherwise, and
              * a customer seeing a second tracking number would reasonably
              * assume a second delivery was coming.
              */}
            {tracking.returns.length > 0 && (
              <div className="mt-4 border-t border-kudlz-border pt-3">
                <p className="mb-2 text-xs font-semibold text-kudlz-faint">
                  Return pickup
                </p>
                {tracking.returns.map((ret, index) => (
                  <p
                    key={ret.awb_code ?? index}
                    className="text-[14px] text-kudlz-ink"
                  >
                    {shipmentStatusLabel(ret.status)}
                    {ret.courier_name ? ` · ${ret.courier_name}` : ""}
                  </p>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="mb-4 rounded-kudlz-card border border-kudlz-border bg-white p-4">
          <h2 className="mb-3 text-[16px] font-bold text-kudlz-ink">Items</h2>
          {order.items?.some((item) => subscriptionOfLine(item)) && (
            <p className="mb-3 text-[13.5px] text-kudlz-subtle">
              Part of your Subscribe &amp; Save subscription.{" "}
              <Link href="/profile/subscriptions" className="font-bold text-[#7778a7] underline underline-offset-2">
                Manage subscription
              </Link>
            </p>
          )}
          <ul>
            {order.items?.map((item, index) => (
              <li
                key={item.id}
                className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 py-1.5"
              >
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-kudlz-surface">
                  <ProductImage
                    src={item.thumbnail}
                    alt=""
                    sizes="44px"
                    iconClassName="h-4 w-4"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block line-clamp-2 text-sm font-semibold text-kudlz-ink">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-kudlz-muted">
                    Qty: {item.quantity}
                  </span>
                  {(() => {
                    // Shown from the line's own record of the discount, so the
                    // saving is stated honestly even after prices change.
                    const plan = subscriptionOfLine(item)
                    return plan ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-kudlz-coral-light px-2 py-0.5 text-[12px] font-bold text-kudlz-coral-ink">
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Subscribe &amp; Save · every {frequencyPeriod(plan.frequency_days)} · {plan.discount_percent}% off
                        {plan.original_unit_price > item.unit_price &&
                          ` (was ${formatCurrency(plan.original_unit_price, order.currency_code)} each)`}
                      </span>
                    ) : null
                  })()}
                </span>
                <span className="shrink-0 text-sm font-semibold text-kudlz-body">
                  {formatCurrency(
                    item.unit_price * item.quantity,
                    order.currency_code
                  )}
                </span>
                {/*
                  Review this product — or see the review already written. Once
                  per product (an order can hold two lines of it), and not on a
                  cancelled order, which never counts as a purchase. Same rule
                  as the iOS order screen.
                */}
                {!isCanceled &&
                  item.product_id &&
                  order.items?.findIndex((other) => other.product_id === item.product_id) === index && (
                    <OrderItemReview
                      productId={item.product_id}
                      productHandle={item.product_handle}
                      reviewerName={reviewerDisplayName(user?.first_name, user?.last_name)}
                    />
                  )}
              </li>
            ))}
          </ul>
        </section>

        {order.shipping_address && (
          <section className="mb-4 rounded-kudlz-card border border-kudlz-border bg-white p-4">
            <h2 className="mb-3 text-[16px] font-bold text-kudlz-ink">
              Delivery Address
            </h2>
            <address className="space-y-0.5 text-[14px] not-italic text-kudlz-subtle">
              <p>
                {order.shipping_address.first_name}{" "}
                {order.shipping_address.last_name}
              </p>
              <p>{order.shipping_address.address_1}</p>
              <p>
                {order.shipping_address.city} -{" "}
                {order.shipping_address.postal_code}
              </p>
              <p>{order.shipping_address.phone}</p>
            </address>
          </section>
        )}

        {/* Only when it differs from delivery — otherwise it would just repeat the card above. */}
        {order.billing_address?.address_1 &&
          addressKey(order.billing_address) !== addressKey(order.shipping_address) && (
          <section className="mb-4 rounded-kudlz-card border border-kudlz-border bg-white p-4">
            <h2 className="mb-3 text-[16px] font-bold text-kudlz-ink">
              Billing Address
            </h2>
            <address className="space-y-0.5 text-[14px] not-italic text-kudlz-subtle">
              <p>
                {order.billing_address.first_name}{" "}
                {order.billing_address.last_name}
              </p>
              <p>{order.billing_address.address_1}</p>
              <p>
                {order.billing_address.city} -{" "}
                {order.billing_address.postal_code}
              </p>
              <p>{order.billing_address.phone}</p>
            </address>
          </section>
        )}

        <section className="rounded-kudlz-card border border-kudlz-border bg-white p-4">
          <h2 className="mb-3 text-[16px] font-bold text-kudlz-ink">
            Order Summary
          </h2>
          <div className="mb-2 flex justify-between">
            <span className="text-sm text-kudlz-muted">Items Subtotal</span>
            <span className="text-sm font-semibold text-kudlz-ink">
              {formatCurrency(orderOriginalItemSubtotal, order.currency_code)}
            </span>
          </div>

          <div className="mb-2 flex justify-between">
            <span className="text-sm text-kudlz-muted">Shipping</span>
            <span className="text-sm font-semibold text-kudlz-ink">
              {formatCurrency(orderShippingSubtotal, order.currency_code)}
            </span>
          </div>
          {(order.platform_fee ?? 0) > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-kudlz-muted">Platform fee</span>
              <span className="text-sm font-semibold text-kudlz-ink">
                {formatCurrency(order.platform_fee ?? 0, order.currency_code)}
              </span>
            </div>
          )}
          {orderItemDiscountTotal > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-kudlz-muted">
                Discount
                {orderDiscountPercent ? (
                  <span className="text-kudlz-faint"> ({orderDiscountPercent}%)</span>
                ) : null}
              </span>
              <span className="text-sm font-semibold text-kudlz-success">
                -{formatCurrency(orderItemDiscountTotal, order.currency_code)}
              </span>
            </div>
          )}

          {gstRows.map((row) => (
            <div key={row.code} className="mb-2 flex justify-between">
              <span className="text-sm text-kudlz-muted">
                {row.code}
                {row.rate !== null && (
                  <span className="text-kudlz-faint"> @ {row.rate}%</span>
                )}
              </span>
              <span className="text-sm font-semibold text-kudlz-ink">
                {formatCurrency(row.amount, order.currency_code)}
              </span>
            </div>
          ))}

          {walletAsCreditLine > 0 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-kudlz-muted">Paid from wallet</span>
              <span className="text-sm font-semibold text-kudlz-success">
                -{formatCurrency(walletAsCreditLine, order.currency_code)}
              </span>
            </div>
          )}
          {orderLoyaltyAmount > 0.001 && (
            <div className="mb-2 flex justify-between">
              <span className="text-sm text-kudlz-muted">KUDLZ Points</span>
              <span className="text-sm font-semibold text-kudlz-success">
                -{formatCurrency(orderLoyaltyAmount, order.currency_code)}
              </span>
            </div>
          )}

          <div className="mt-1 flex justify-between border-t border-kudlz-divider pt-3">
            <span className="text-base font-bold text-kudlz-ink">
              {orderPaidTotal > 0.001 ? "Total paid" : "Total"}
            </span>
            <span className="text-lg font-bold text-kudlz-primary">
              {orderPaidTotal > 0.001
                ? formatCurrency(orderPaidTotal, order.currency_code)
                : "Nothing charged"}
            </span>
          </div>

          {walletAsPayment > 0 && (
            <div className="mt-3 flex items-center justify-between border-t border-kudlz-divider pt-3">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-kudlz-ink">
                <Wallet className="h-4 w-4 text-kudlz-primary" aria-hidden="true" />
                Paid from wallet
              </span>
              <span className="text-sm font-bold text-kudlz-success">
                {formatCurrency(walletAsPayment, order.currency_code)}
              </span>
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={handleInvoiceDownload}
          disabled={downloadingInvoice}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-kudlz-primary bg-white text-[16px] font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-primary/5 disabled:opacity-60"
        >
          {downloadingInvoice ? (
            <Spinner className="h-5 w-5 text-kudlz-primary" label="Preparing invoice" />
          ) : (
            <>
              <FileText className="h-5 w-5" aria-hidden="true" />
              Download tax invoice
            </>
          )}
        </button>

        <ErrorBanner message={cancelError} />

        {canCancel && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              disabled={cancelling}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-[16px] font-semibold text-kudlz-danger disabled:opacity-60"
            >
              {cancelling ? (
                <Spinner className="h-5 w-5 text-kudlz-danger" label="Cancelling order" />
              ) : (
                "Cancel this order"
              )}
            </button>
            <p className="mt-2 text-center text-[12px] text-kudlz-faint">
              Available until the order is dispatched. Anything already paid is
              refunded to your original payment method.
            </p>
          </div>
        )}

        {/* Frontend feedback trigger / section for this order */}
        <div className="mt-4 flex justify-end">
          <OrderFeedbackPrompt
            orderId={order.id}
            fulfillmentStatus={order.fulfillment_status ?? undefined}
            autoOpen={hasFeedbackToken}
            orderItems={order.items
              ?.filter((item) => !!item.product_id)
              .map((item) => ({
                product_id: item.product_id as string,
                title: item.title,
                thumbnail: item.thumbnail ?? undefined,
              }))}
          />
        </div>
      </div>

      <CancelOrderDialog
        open={confirmCancel}
        hasCapturedPayment={hasCapturedPayment}
        walletPortion={orderWallet?.spent ?? 0}
        currencyCode={order.currency_code}
        busy={cancelling}
        onConfirm={handleCancel}
        onCancel={() => {
          setConfirmCancel(false)
          setCancelError(null)
        }}
      />
    </div>
  )
}