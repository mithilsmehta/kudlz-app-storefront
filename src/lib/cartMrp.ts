/**
 * MRP (maximum retail price) for the lines of a cart or an order.
 *
 * The product page already shows "₹650.00  16% off" beside the selling price,
 * read from the catalogue's own `metadata.mrp` (see getMrp in
 * lib/productFacets.ts). The cart and the checkout summary did not, so a
 * shopper watched a ₹650 product become a bare "₹546.00" one screen later with
 * the saving they had just been shown nowhere on the page. This module is what
 * lets those two screens state the same saving from the same field.
 *
 * ── WHY THE MRP SAVING IS NOT THE DISCOUNT ROW ──────────────────────────────
 *
 * There are two different reductions in play and they must never be merged:
 *
 *   MRP → selling price   is the catalogue's own markdown. It is baked into the
 *                         price Medusa charges; nothing is subtracted for it at
 *                         checkout, and it is the same for every shopper.
 *   selling price → paid  is a promotion (a coupon, a B1G1, Subscribe & Save).
 *                         Medusa applies it to the cart and reports it as
 *                         `discount_subtotal`.
 *
 * Adding them into one "you saved" row would double-count against the Total,
 * because only the second one is actually deducted anywhere in the arithmetic.
 * So the summary lists the MRP pair ABOVE the Subtotal, where they close onto
 * it exactly:
 *
 *   Total MRP − MRP discount = Subtotal − Promotion discount + Delivery + GST = Total
 *
 * ── WHY EVERY LINE COUNTS TOWARDS TOTAL MRP ─────────────────────────────────
 *
 * A line with no MRP in its metadata contributes its own selling price to the
 * MRP total rather than nothing at all. Otherwise a cart mixing one marked-down
 * product with one that was never marked down reports a Total MRP lower than
 * its own Subtotal, and the two rows no longer subtract to it. Such a line adds
 * nothing to the saving, which is the truthful outcome: it was never discounted.
 *
 * Nothing here invents a figure. With no `metadata.mrp` anywhere in the cart the
 * saving is zero and the caller renders no MRP rows at all — exactly as the
 * product page shows a bare price for those products.
 */

import type { CartItem } from "@/lib/api"

/** The line's MRP for one unit, or null when the catalogue carries none. */
export function lineMrpUnit(item: CartItem): number | null {
  const raw =
    (item.product?.metadata as Record<string, unknown> | undefined)?.mrp ??
    (item.variant?.metadata as Record<string, unknown> | undefined)?.mrp

  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : null

  /*
   * An MRP at or below what we are charging is not a saving, and printing it
   * struck through would claim one that does not exist. Treated as absent, the
   * same test getMrp applies on the product page.
   */
  if (!n || !Number.isFinite(n) || n <= item.unit_price) return null
  return n
}

export type LineMrp = {
  /** MRP × quantity — what the line would have cost at list price. */
  mrpTotal: number
  /** unit_price × quantity — the pre-promotion, pre-tax line price. */
  sellTotal: number
  /** Whole percent off, for the badge beside the struck-through figure. */
  percentOff: number
}

/** Null when this line has no MRP to compare against. */
export function lineMrp(item: CartItem): LineMrp | null {
  const unit = lineMrpUnit(item)
  if (unit === null) return null

  const mrpTotal = unit * item.quantity
  const sellTotal = item.unit_price * item.quantity

  return {
    mrpTotal,
    sellTotal,
    percentOff: Math.round(((unit - item.unit_price) / unit) * 100),
  }
}

export type CartMrp = {
  /** Σ over lines of (MRP or selling price) × quantity. */
  mrpTotal: number
  /** Σ of the catalogue markdown. Zero when no line carries an MRP. */
  savings: number
  /** Whole percent off across the cart, for the row label. */
  percentOff: number
}

/**
 * The cart-wide MRP pair. Returns null when there is no saving to state, which
 * is the caller's signal to render neither row.
 */
export function cartMrp(items?: CartItem[]): CartMrp | null {
  let mrpTotal = 0
  let sellTotal = 0

  for (const item of items ?? []) {
    const sell = item.unit_price * item.quantity
    sellTotal += sell
    mrpTotal += (lineMrpUnit(item) ?? item.unit_price) * item.quantity
  }

  const savings = Math.round((mrpTotal - sellTotal) * 100) / 100
  if (savings <= 0.001) return null

  return {
    mrpTotal: Math.round(mrpTotal * 100) / 100,
    savings,
    percentOff: Math.round((savings / mrpTotal) * 100),
  }
}
