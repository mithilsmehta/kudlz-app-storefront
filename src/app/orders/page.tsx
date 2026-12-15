"use client"

/**
 * ============================================================
 * KUDLZ — MY ORDERS
 * ============================================================
 *
 * IMPORTANT:
 * Existing order functionality is preserved.
 *
 * - Authentication is still required
 * - Orders still come from getCustomerOrders()
 * - Real Medusa Order objects are still used
 * - Existing fulfillment/status logic is preserved
 * - Product images are preserved
 * - Currency formatting is preserved
 * - Order reference formatting is preserved
 * - Each order still links to /order/[id]
 *
 * Only the visual design has been changed.
 */

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import {
  Package,
  Truck,
  Clock,
  CheckCircle,
  XCircle,
  ChevronRight,
} from "@/components/icons"

import { Order, getCustomerOrders } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { formatOrderReference } from "@/lib/order-reference"
import {
  formatOrderDate,
  getStatusDisplay,
  type OrderStatusLabel,
} from "@/lib/orderStatus"
import { useRequireAuth } from "@/lib/useRequireAuth"

import ProductImage from "@/components/ProductImage"
import AccountSubPage from "@/components/account/AccountSubPage"
import Spinner from "@/components/Spinner"

/**
 * ============================================================
 * ORDER FILTER
 * ============================================================
 *
 * The status logic and the date formatter that used to live here moved to
 * lib/orderStatus.ts when the account overview started showing the same chips
 * against its three most recent orders. Behavior is unchanged; there is now
 * one definition of it instead of two.
 */

type OrderFilter = "All" | OrderStatusLabel

/**
 * ============================================================
 * ORDERS PAGE
 * ============================================================
 */

export default function OrdersPage() {
  /**
   * Existing authentication protection.
   */

  const { isReady } = useRequireAuth()

  /**
   * Existing order data.
   */

  const [orders, setOrders] = useState<Order[]>([])

  /**
   * Existing loading state.
   */

  const [isLoading, setIsLoading] = useState(true)

  /**
   * New UI-only filter.
   *
   * This doesn't affect Medusa.
   * It only filters the already-loaded orders.
   */

  const [filter, setFilter] = useState<OrderFilter>("All")

  /**
   * ==========================================================
   * LOAD REAL CUSTOMER ORDERS
   * ==========================================================
   *
   * This is your existing functionality.
   */

  useEffect(() => {
    if (!isReady) {
      return
    }

    let cancelled = false

    const load = async () => {
      try {
        const data = await getCustomerOrders()

        if (!cancelled) {
          setOrders(data)
        }
      } catch (error) {
        console.log("Error loading orders:", error)
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [isReady])

  /**
   * ==========================================================
   * FILTER ORDERS
   * ==========================================================
   */

  const filteredOrders = useMemo(() => {
    if (filter === "All") {
      return orders
    }

    return orders.filter((order) => {
      return getStatusDisplay(order).label === filter
    })
  }, [orders, filter])

  /**
   * ==========================================================
   * LOADING
   * ==========================================================
   */

  /*
   * AccountSubPage owns the back bar, the nav rail and the sign-in redirect for
   * every account page, so this branch is now only about this page's own load.
   */
  if (!isReady || isLoading) {
    return (
      <AccountSubPage title="My Orders">
        <div
          className="
            flex
            flex-col
            items-center
            justify-center

            py-16
          "
        >
          <Spinner
            className="
              h-8
              w-8

              text-kudlz-primary
            "
            label="Loading orders"
          />

          <p
            className="
              mt-3

              text-[13px]

              text-[#6b6da0]
            "
          >
            Fetching your order history...
          </p>
        </div>
      </AccountSubPage>
    )
  }

  return (
    <AccountSubPage title="My Orders">
      <div className="mx-auto w-full max-w-[1050px]">
        {/* ====================================================
            INTRO
           ==================================================== */}

        <div>
          <p
            className="
              text-[11px]
              font-bold
              uppercase
              tracking-[0.15em]

              text-[#8081ad]
            "
          >
            Your purchases
          </p>

          <div
            className="
              mt-1

              flex
              flex-col
              gap-2

              sm:flex-row
              sm:items-end
              sm:justify-between
            "
          >
            <div>
              {/* AccountSubPage's ScreenHeader already renders "My Orders" as the page's h1. */}
              <h2
                className="
                  font-display
                  text-[25px]
                  font-semibold
                  tracking-[-0.025em]

                  text-kudlz-primary

                  md:text-[30px]
                "
              >
                Order history
              </h2>

              <p
                className="
                  mt-1

                  text-[12px]
                  leading-5

                  text-[#4b4d70]
                "
              >
                View your purchases, delivery progress and previous orders.
              </p>
            </div>

            {orders.length > 0 && (
              <p
                className="
                  text-[11px]

                  text-[#8788b1]
                "
              >
                {orders.length} {orders.length === 1 ? "order" : "orders"}
              </p>
            )}
          </div>
        </div>

        {/* ====================================================
            NO ORDERS
           ==================================================== */}

        {orders.length === 0 ? (
          <div className="account-empty mt-8">
            <div
              className="
                flex
                h-28
                w-28
                items-center
                justify-center

                rounded-full

                bg-kudlz-surface

                text-[#6d6ea1]
              "
            >
              <img src="/profile-design/pets/dog-head.webp" alt="" width={110} height={110} />
            </div>

            <h2
              className="
                mt-5

                font-display
                text-[22px]
                font-semibold

                text-kudlz-primary
              "
            >
              No orders yet
            </h2>

            <p
              className="
                mt-2
                max-w-[380px]

                text-[12px]
                leading-5

                text-[#4b4d70]
              "
            >
              When you place an order, you&apos;ll be able to see its status,
              items and delivery information here.
            </p>

            <Link
              href="/products"
              className="
                kudlz-button-primary

                mt-6
              "
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            {/* =================================================
                STATUS FILTERS
               ================================================= */}

            <div
              className="
                mt-6

                flex
                gap-2

                overflow-x-auto
                pb-1

                no-scrollbar
              "
            >
              {(
                [
                  "All",
                  "Processing",
                  "Shipped",
                  "Delivered",
                  "Canceled",
                ] as OrderFilter[]
              ).map((item) => {
                const active = filter === item

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    className={`
                      shrink-0

                      rounded-full

                      border

                      px-4
                      py-2

                      text-[11px]
                      font-semibold

                      transition-colors

                      ${
                        active
                          ? `
                            border-kudlz-primary
                            bg-kudlz-primary
                            text-white
                          `
                          : `
                            border-[#d7d7e5]
                            bg-white
                            text-[#5f6097]

                            hover:border-[#a4a4c4]
                            hover:text-kudlz-primary
                          `
                      }
                    `}
                  >
                    {item}
                  </button>
                )
              })}
            </div>

            {/* =================================================
                NO ORDERS FOR SELECTED FILTER
               ================================================= */}

            {filteredOrders.length === 0 ? (
              <div
                className="
                  mt-6

                  rounded-[18px]

                  border
                  border-dashed
                  border-[#e3e4ed]

                  bg-[#fff3e6]

                  px-5
                  py-12

                  text-center
                "
              >
                <Package
                  className="
                    mx-auto

                    h-6
                    w-6

                    text-[#9697bb]
                  "
                  aria-hidden="true"
                />

                <h2
                  className="
                    mt-3

                    font-display
                    text-[18px]
                    font-semibold

                    text-kudlz-primary
                  "
                >
                  No {filter.toLowerCase()} orders
                </h2>

                <p
                  className="
                    mt-1

                    text-[11px]

                    text-[#7677a6]
                  "
                >
                  You don&apos;t currently have orders with this status.
                </p>

                <button
                  type="button"
                  onClick={() => setFilter("All")}
                  className="
                    mt-4

                    text-[11px]
                    font-semibold

                    text-kudlz-dark

                    hover:underline
                  "
                >
                  View all orders
                </button>
              </div>
            ) : (
              /* ===============================================
                 ORDER LIST
                 =============================================== */

              <ul
                className="
                  mt-6

                  space-y-4
                "
              >
                {filteredOrders.map((order) => {
                  const { label, className, Icon } = getStatusDisplay(order)

                  return (
                    <li key={order.id}>
                      {/* =====================================
                            EXISTING ORDER DETAIL LINK
                           ===================================== */}

                      <Link
                        href={`/order/${order.id}`}
                        data-account-card
                        className="
                            group

                            block

                            overflow-hidden

                            rounded-[18px]

                            border
                            border-[#dcdce8]

                            bg-white

                            shadow-[0_5px_18px_rgba(28,30,108,0.04)]

                            transition-all
                            duration-200

                            hover:-translate-y-0.5
                            hover:border-[#d1d2e2]
                            hover:shadow-[0_10px_26px_rgba(28,30,108,0.07)]
                          "
                      >
                        {/* ===============================
                              ORDER HEADER
                             =============================== */}

                        <div
                          className="
                              flex
                              flex-col
                              gap-3

                              border-b
                              border-[#f2f3f8]

                              bg-[#fff3e6]

                              px-4
                              py-4

                              sm:flex-row
                              sm:items-center
                              sm:justify-between

                              md:px-5
                            "
                        >
                          <div
                            className="
                                flex
                                items-center
                                gap-3
                              "
                          >
                            <span
                              className="
                                  flex
                                  h-9
                                  w-9
                                  shrink-0
                                  items-center
                                  justify-center

                                  rounded-[10px]

                                  bg-kudlz-surface

                                  text-[#585a93]
                                "
                            >
                              <Package className="h-4 w-4" aria-hidden="true" />
                            </span>

                            <div>
                              <p
                                className="
                                    text-[10px]
                                    uppercase
                                    tracking-[0.08em]

                                    text-[#898ab3]
                                  "
                              >
                                Order
                              </p>

                              <p
                                className="
                                    mt-0.5

                                    text-[13px]
                                    font-semibold

                                    text-kudlz-primary
                                  "
                              >
                                {formatOrderReference(order)}
                              </p>
                            </div>
                          </div>

                          {/* STATUS */}

                          <span
                            className={`
                                inline-flex
                                w-fit
                                items-center
                                gap-1.5

                                rounded-full

                                border

                                px-2.5
                                py-1.5

                                text-[10px]
                                font-bold
                                uppercase
                                tracking-[0.06em]

                                ${className}
                              `}
                          >
                            <Icon className="h-3 w-3" aria-hidden="true" />

                            {label}
                          </span>
                        </div>

                        {/* ===============================
                              ORDER BODY
                             =============================== */}

                        <div
                          className="
                              px-4
                              py-4

                              md:px-5
                            "
                        >
                          {/* DATE */}

                          <p
                            className="
                                flex
                                items-center
                                gap-1.5

                                text-[11px]

                                text-[#7f80ac]
                              "
                          >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Placed on {formatOrderDate(order.created_at)}
                          </p>

                          {/* =============================
                                REAL ORDER ITEMS
                               ============================= */}

                          <ul
                            className="
                                mt-4

                                divide-y
                                divide-[#f2f3f8]
                              "
                          >
                            {order.items && order.items.length > 0 ? (
                              order.items.map((lineItem) => (
                                <li
                                  key={lineItem.id}
                                  className="
                                        flex
                                        items-center
                                        gap-3

                                        py-3

                                        first:pt-0
                                      "
                                >
                                  {/* PRODUCT IMAGE */}

                                  <span
                                    className="
                                          relative

                                          h-12
                                          w-12
                                          shrink-0

                                          overflow-hidden

                                          rounded-[10px]

                                          border
                                          border-[#f2f3f8]

                                          bg-[#fff3e6]
                                        "
                                  >
                                    <ProductImage
                                      src={lineItem.thumbnail}
                                      alt={lineItem.title || ""}
                                      sizes="48px"
                                      iconClassName="h-4 w-4"
                                    />
                                  </span>

                                  {/* ITEM */}

                                  <span
                                    className="
                                          min-w-0
                                          flex-1
                                        "
                                  >
                                    <span
                                      className="
                                            block
                                            truncate

                                            text-[12px]
                                            font-semibold

                                            text-[#2e3078]
                                          "
                                    >
                                      {lineItem.title}
                                    </span>

                                    <span
                                      className="
                                            mt-0.5
                                            block

                                            text-[10px]

                                            text-[#8182ad]
                                          "
                                    >
                                      Qty: {lineItem.quantity}
                                    </span>
                                  </span>

                                  {/* PRICE */}

                                  <span
                                    className="
                                          shrink-0

                                          text-[12px]
                                          font-semibold

                                          text-[#484988]
                                        "
                                  >
                                    {formatCurrency(
                                      lineItem.unit_price * lineItem.quantity,
                                      order.currency_code,
                                    )}
                                  </span>
                                </li>
                              ))
                            ) : (
                              <li
                                className="
                                    py-3

                                    text-[11px]
                                    italic

                                    text-[#8f90b7]
                                  "
                              >
                                Item details unavailable
                              </li>
                            )}
                          </ul>

                          {/* =============================
                                TOTAL
                               ============================= */}

                          <div
                            className="
                                mt-3

                                flex
                                items-center
                                justify-between

                                border-t
                                border-[#f2f3f8]

                                pt-4
                              "
                          >
                            <div>
                              <p
                                className="
                                    text-[10px]

                                    text-[#8687b1]
                                  "
                              >
                                Total amount
                              </p>

                              <p
                                className="
                                    mt-0.5

                                    text-[16px]
                                    font-bold

                                    text-kudlz-primary
                                  "
                              >
                                {formatCurrency(
                                  order.total,
                                  order.currency_code,
                                )}
                              </p>
                            </div>

                            <span
                              className="
                                  flex
                                  items-center
                                  gap-1

                                  text-[11px]
                                  font-semibold

                                  text-kudlz-dark

                                  transition-transform

                                  group-hover:translate-x-0.5
                                "
                            >
                              View details
                              <ChevronRight
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </AccountSubPage>
  )
}
