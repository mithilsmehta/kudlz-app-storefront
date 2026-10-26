/**
 * How an order's state is named and coloured on screen.
 *
 * Lifted out of app/orders/page.tsx because the account overview now shows the
 * three most recent orders with the same status chips. Two copies of this would
 * be two places to disagree about what "shipped" looks like, and the account
 * page is exactly where a customer compares a chip against the one they just
 * saw on the orders list.
 *
 * The precedence is the original page's and is deliberate: a cancelled order is
 * cancelled whatever its fulfillment says, so `status` is checked before
 * `fulfillment_status`.
 */

import { CheckCircle, Clock, Package, Truck, XCircle } from "@/components/icons"
import type { Order } from "@/lib/api"

export type OrderStatusLabel =
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Canceled"

export interface StatusDisplay {
  label: OrderStatusLabel
  /** Border/background/text classes for the chip, in the warm palette. */
  className: string
  Icon: typeof Package
}

export const getStatusDisplay = (order: Order): StatusDisplay => {
  if (order.status === "canceled") {
    return {
      label: "Canceled",
      className: "border-[#d8d9e6] bg-[#f2f3f8] text-[#a64d43]",
      Icon: XCircle,
    }
  }

  const fulfillment = order.fulfillment_status || "not_fulfilled"

  if (["delivered", "partially_delivered"].includes(fulfillment)) {
    return {
      label: "Delivered",
      className: "border-[#d6d6e4] bg-[#f2f3f8] text-[#494b89]",
      Icon: CheckCircle,
    }
  }

  if (["shipped", "partially_shipped"].includes(fulfillment)) {
    return {
      label: "Shipped",
      className: "border-[#dcdce8] bg-[#f2f3f8] text-[#606198]",
      Icon: Truck,
    }
  }

  return {
    label: "Processing",
    className: "border-[#dcdde9] bg-[#f2f3f8] text-[#6e6fa1]",
    Icon: Clock,
  }
}

/** "12 Sep 2026". Falls back rather than rendering "Invalid Date". */
export const formatOrderDate = (dateStr?: string) => {
  if (!dateStr) {
    return "Recent"
  }

  return new Date(dateStr).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * A Shiprocket status turned into something a customer should read.
 *
 * The backend stores the courier's own vocabulary — "OUT_FOR_DELIVERY",
 * "RTO_INITIATED" — which is right for a database and wrong for a person. This
 * is the one place that translation happens, so a new status is added here and
 * appears everywhere at once.
 *
 * Two deliberate softenings, because the literal truth is alarming and
 * unhelpful:
 *
 *   - Every RTO state reads as "Returning to seller". A customer does not need
 *     to know the difference between RTO_INITIATED, RTO_NDR and
 *     RTO_OUT_FOR_DELIVERY, and the distinction only matters to whoever is
 *     handling it at our end.
 *   - LOST and DAMAGED read as "Delayed — we're looking into it". Telling
 *     someone their parcel is destroyed via a status chip, before anyone has
 *     contacted them about a refund, is not the right way for them to find out.
 *
 * An unknown status falls back to "In progress" rather than showing a raw code.
 */
export const shipmentStatusLabel = (status?: string | null): string => {
  if (!status) {
    return "In progress"
  }

  const labels: Record<string, string> = {
    pending: "Preparing your order",
    AWB_ASSIGNED: "Ready to ship",
    LABEL_GENERATED: "Ready to ship",
    PICKUP_SCHEDULED: "Pickup scheduled",
    PICKUP_QUEUED: "Pickup scheduled",
    PICKUP_RESCHEDULED: "Pickup rescheduled",
    MANIFEST_GENERATED: "Ready to ship",
    SHIPMENT_BOOKED: "Ready to ship",
    SHIPPED: "Shipped",
    IN_TRANSIT: "In transit",
    REACHED_DESTINATION_HUB: "At your local hub",
    REACHED_WAREHOUSE: "In transit",
    OUT_FOR_DELIVERY: "Out for delivery",
    DELIVERED: "Delivered",
    FULFILLED: "Delivered",
    CANCELLED: "Cancelled",
    UNDELIVERED: "Delivery attempted",
    DELAYED: "Delayed",
    PARTIAL_DELIVERED: "Partly delivered",

    // Softened on purpose — see the header.
    RTO_INITIATED: "Returning to seller",
    RTO_ACKNOWLEDGED: "Returning to seller",
    RTO_DELIVERED: "Returned to seller",
    RTO_NDR: "Returning to seller",
    RTO_OUT_FOR_DELIVERY: "Returning to seller",
    LOST: "Delayed, we're looking into it",
    DAMAGED: "Delayed, we're looking into it",
    DESTROYED: "Delayed, we're looking into it",
    MISROUTED: "Delayed, we're looking into it",
    PICKUP_ERROR: "Preparing your order",
    PICKUP_EXCEPTION: "Preparing your order",
  }

  return labels[status] ?? "In progress"
}
