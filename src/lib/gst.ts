/**
 * Turns Medusa's tax lines into the GST rows a customer can read.
 *
 * Shared by checkout and the order page, which need exactly the same breakdown
 * from exactly the same shape — a cart and an order both carry `items` with
 * `tax_lines` and `shipping_methods` with `tax_lines`.
 *
 * The derivation exists because Medusa returns the tax LINES (code, rate,
 * description) per line but the rupee figure only as an aggregate `tax_total`.
 *
 * The split is done by RATE SHARE of the line's own tax_total, not by multiplying
 * a base by the rate. That is not a stylistic choice — multiplying gets the wrong
 * answer the moment a promotion is involved. A line at 1798 with a B1G1 discount
 * of 899 is taxed on 899, so its tax_total is 161.82; computing 1798 x 9% gives
 * 161.82 for CGST ALONE and 323.64 across the pair, double the tax actually
 * charged. Splitting the line's own tax_total 9:9 gives 80.91 each, which is both
 * correct and exactly reconciled to the total by construction.
 *
 * Intra-state rates are always an even 50/50 split, so CGST and SGST come out
 * equal, as they must on a valid invoice.
 */

import type { CartTaxLine } from "@/lib/api"

export type GstRow = {
  /** "CGST" | "SGST" | "IGST" — what the row is labelled. */
  code: string
  amount: number
  /**
   * The rate to print beside the label, or null when the lines under this
   * component disagree. A cart holding a 5% food and an 18% collar has no single
   * "CGST rate", and printing either would misstate the other line.
   */
  rate: number | null
}

type TaxedLine = {
  /** Tax actually charged on this line, already net of any discount. */
  tax_total?: number
  /** Pre-tax, PRE-discount line total. Only used for the fallback below. */
  subtotal?: number
  /** Tax-exclusive discount on this line. */
  discount_subtotal?: number
  tax_lines?: CartTaxLine[]
}

/**
 * CGST above SGST above IGST, never insertion order. A summary whose rows
 * reshuffle between recalculations reads as broken even when every number in it
 * is right.
 */
const DISPLAY_ORDER = ["CGST", "SGST", "UTGST", "IGST"]

export function buildGstRows({
  items,
  shippingMethods,
  taxTotal,
}: {
  items?: TaxedLine[]
  shippingMethods?: TaxedLine[]
  /** The order's or cart's own `tax_total`, used to absorb rounding drift. */
  taxTotal?: number
}): GstRow[] {
  const byCode = new Map<string, { amount: number; rates: Set<number> }>()

  const collect = (lines?: TaxedLine[]) => {
    for (const line of lines ?? []) {
      const taxLines = (line.tax_lines ?? []).filter(
        (taxLine) => (Number(taxLine.rate) || 0) > 0
      )
      if (!taxLines.length) {
        continue
      }

      const rateSum = taxLines.reduce(
        (acc, taxLine) => acc + (Number(taxLine.rate) || 0),
        0
      )

      /*
       * The line's own tax figure, which Medusa has already computed on the
       * discounted base. Falls back to base x rate only where tax_total is
       * absent, and then nets the discount off the base for the same reason.
       */
      const lineTax =
        typeof line.tax_total === "number"
          ? line.tax_total
          : (Math.max(0, (line.subtotal ?? 0) - (line.discount_subtotal ?? 0)) *
              rateSum) /
            100

      for (const taxLine of taxLines) {
        const rate = Number(taxLine.rate) || 0
        /*
         * Shipping components fold into the same row. `CGST_SHIPPING` is still
         * CGST as far as a customer or an invoice is concerned, and splitting
         * "CGST" from "CGST Shipping" on screen would be four rows saying what
         * two can. (With delivery GST off there are no shipping lines at all,
         * but this keeps working if it is ever switched back on.)
         */
        const code = (taxLine.code || "GST").replace("_SHIPPING", "")
        const row = byCode.get(code) ?? { amount: 0, rates: new Set<number>() }
        row.amount += rateSum > 0 ? (lineTax * rate) / rateSum : 0
        row.rates.add(rate)
        byCode.set(code, row)
      }
    }
  }

  collect(items)
  collect(shippingMethods)

  const rows: GstRow[] = [...byCode.entries()]
    .map(([code, row]) => ({
      code,
      amount: Math.round(row.amount * 100) / 100,
      rate: row.rates.size === 1 ? [...row.rates][0] : null,
    }))
    .filter((row) => row.amount > 0)
    .sort((a, b) => {
      const ai = DISPLAY_ORDER.indexOf(a.code)
      const bi = DISPLAY_ORDER.indexOf(b.code)
      return (
        (ai < 0 ? DISPLAY_ORDER.length : ai) - (bi < 0 ? DISPLAY_ORDER.length : bi)
      )
    })

  /*
   * Reconcile to the authoritative tax_total. Per-line rounding can leave the
   * rows a paisa off the figure baked into Total, and a summary that does not add
   * up is read as a bug in the price rather than in the rounding. The remainder
   * goes on the largest row, where it is proportionally least visible.
   */
  if (rows.length && typeof taxTotal === "number") {
    const summed = rows.reduce((acc, row) => acc + row.amount, 0)
    const drift = Math.round((taxTotal - summed) * 100) / 100
    if (drift !== 0) {
      const largest = rows.reduce((a, b) => (b.amount > a.amount ? b : a))
      largest.amount = Math.round((largest.amount + drift) * 100) / 100
    }
  }

  return rows
}

/**
 * The item-level discount, tax-EXCLUSIVE, for the Discount row of a summary
 * whose other rows are tax-exclusive too.
 *
 * Summed from the lines rather than read off `discount_subtotal`, because that
 * cart-level field also carries any shipping discount. The Shipping row shows its
 * own net figure and renders a free-delivery coupon as a struck-through FREE, so
 * including the shipping saving here as well would show the same money twice.
 *
 * Not `discount_total` and not `item_discount_total` either: despite the names,
 * both are tax-INCLUSIVE — on a 1798 line with an 899 B1G1 discount they read
 * 1060.82, which subtracted from a pre-tax Items row overstates the saving by the
 * tax on it and leaves the column short.
 *
 * And not `item_subtotal - original_item_subtotal`: Medusa reports both as the
 * PRE-discount figure (1798 in that same example), so the subtraction is always
 * zero and the row silently disappears.
 */
export function itemDiscountSubtotal(items?: TaxedLine[]): number {
  return (items ?? []).reduce(
    (acc, item) => acc + (item.discount_subtotal ?? 0),
    0
  )
}
