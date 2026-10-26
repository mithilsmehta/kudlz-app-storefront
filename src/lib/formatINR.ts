/** Whole-rupee Indian digit grouping (₹12,499), for the static dog catalogue. */
export const formatINR = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`

export const discountPct = (mrp: number, price: number): number =>
  mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0
