"use client"

/**
 * ============================================================
 * ESTIMATED DELIVERY DATE
 * ============================================================
 *
 * Turns a pincode into a real calendar date by running it through the same
 * serviceability endpoint the delivery widget and the product-page ETA already
 * use, and adding its `eta_days` to today.
 *
 * WHY THIS IS A HOOK RATHER THAN A DATE COMPUTED WHEREVER IT IS NEEDED. Three
 * screens now show a delivery date — the cart line items, the checkout summary
 * and the order confirmation — and they must agree. A shopper told "Delivers
 * Wed, 16 Sep" in the cart and "Fri, 18 Sep" at checkout has been told the
 * store does not know, which is worse than being told nothing.
 *
 * IT RETURNS NULL RATHER THAN GUESSING. No pincode stored, an unserviceable
 * pincode, a failed request, or a backend that returns no `eta_days` all give
 * null, and every caller renders nothing at all in that case. A delivery date
 * is a promise; an invented one is a broken promise with a date on it.
 */

import { useEffect, useState } from "react"

import { getServiceability, getStoredDeliveryLocation } from "@/lib/api"

/**
 * @param pincode An explicit pincode — an order's shipping address, say. Pass
 *   undefined to use whichever delivery location the shopper last set, which is
 *   what the cart wants.
 */
export function useDeliveryEta(pincode?: string | null): Date | null {
  const [date, setDate] = useState<Date | null>(null)

  useEffect(() => {
    /*
     * `getStoredDeliveryLocation` reads localStorage, so it is only consulted
     * inside the effect — on the server there is no storage to read, and
     * calling it during render would make the first client paint disagree with
     * the server's HTML.
     */
    const resolved = pincode ?? getStoredDeliveryLocation()?.pincode ?? null

    if (!resolved) {
      setDate(null)
      return
    }

    let live = true

    getServiceability(String(resolved))
      .then((result) => {
        if (!live) return
        if (!result?.serviceable || result.eta_days == null) {
          setDate(null)
          return
        }

        const eta = new Date()
        // Promise is 5–6 days: never earlier than day 5, and the date shown is the end of that window.
        eta.setDate(eta.getDate() + Math.max(Math.ceil(result.eta_days), 5) + 1)
        setDate(eta)
      })
      .catch(() => {
        if (live) setDate(null)
      })

    return () => {
      live = false
    }
  }, [pincode])

  return date
}

/** "Wed, 16 Sep" — the form every screen shows a delivery date in. */
export const formatEtaDate = (date: Date): string =>
  date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
