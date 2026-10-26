"use client"

/**
 * ============================================================
 * MAKES THE CART ABLE TO SHOW GST
 * ============================================================
 *
 * The cart summary has had CGST/SGST/IGST rows for a while, and on a cart with
 * no address they were empty — the column showed "GST is calculated at
 * checkout" and a Total that then grew at the next step. That note was honest
 * but it was not necessary: the shopper has usually already told us where the
 * order is going, in the "Deliver to 380013" widget in the header.
 *
 * So this hook closes the loop. It reads the stored delivery pincode, resolves
 * it through the same `/store/serviceability` endpoint the widget and the ETA
 * already use — which answers with the destination state code — and writes
 * `country_code` + `province` + `postal_code` onto the cart. The backend's GST
 * provider reads `province` to decide intra-state (CGST + SGST) from
 * inter-state (IGST), so the rows fill in and the Total on the cart becomes the
 * Total at checkout.
 *
 * ── WHY THIS IS NOT GUESSWORK ───────────────────────────────────────────────
 *
 * Without a province the provider has to assume something, and it assumes
 * inter-state: a cart with no address comes back taxed IGST whatever the
 * shopper's actual state. For anyone in the warehouse's own state that is the
 * wrong split — the right total, but CGST + SGST on the invoice, not IGST. A
 * pincode the shopper themselves entered is a better answer than that default,
 * and it is the same pincode the delivery date already promises against.
 *
 * ── WHAT IT DELIBERATELY DOES NOT DO ────────────────────────────────────────
 *
 * It writes ONLY the three location fields. No name, no street, no phone — the
 * cart is not being pre-filled on the shopper's behalf, and checkout still asks
 * for and overwrites the full address exactly as before. It also never clears
 * an address that is already there: once checkout has written a real one, that
 * one is authoritative and a stale pincode must not override it.
 *
 * It writes at most once per (cart, pincode) pair, tracked in a ref, because
 * every write recalculates the cart and re-renders this hook's host — without
 * the guard that is a loop.
 */

import { useEffect, useRef } from "react"

import {
  getServiceability,
  getStoredDeliveryLocation,
  updateCartTaxLocation,
  type Cart,
} from "@/lib/api"

export function useCartTaxLocation(
  cart: Cart | null,
  refreshCart: () => Promise<unknown>,
) {
  /** `${cartId}:${pincode}` pairs already attempted, successfully or not. */
  const attempted = useRef(new Set<string>())

  useEffect(() => {
    if (!cart?.id || !(cart.items?.length ?? 0)) return

    /*
     * A cart that already has a province is left alone. Either checkout wrote a
     * real address, or this hook already ran — in both cases the tax lines are
     * there and there is nothing to fix.
     */
    if (cart.shipping_address?.province) return

    const pincode = getStoredDeliveryLocation()?.pincode
    if (!pincode) return

    const key = `${cart.id}:${pincode}`
    if (attempted.current.has(key)) return
    attempted.current.add(key)

    let live = true

    void (async () => {
      try {
        const result = await getServiceability(String(pincode))
        /*
         * `state` is the two-letter code the provider matches on. No state, or
         * an unserviceable pincode, leaves the cart as it was and the summary
         * keeps its "calculated at checkout" note — which is the right answer
         * when we genuinely do not know where the order is going.
         */
        if (!live || !result?.state) return

        await updateCartTaxLocation(cart.id, {
          country_code: "in",
          province: result.state,
          postal_code: String(pincode),
        })
        if (live) await refreshCart()
      } catch {
        /*
         * Swallowed on purpose. This is an enhancement to a summary that
         * already renders correctly without it; a failed serviceability call
         * must not break the cart page.
         */
      }
    })()

    return () => {
      live = false
    }
  }, [cart?.id, cart?.items?.length, cart?.shipping_address?.province, refreshCart])
}
