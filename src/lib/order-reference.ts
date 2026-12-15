/**
 * Customer-facing order reference: KDZ-YYMM-0000001.
 *
 *   KDZ      the KUDLZ store
 *   YYMM     year and month the order was placed, in Indian time (2611 = Nov 2026)
 *   0000001  the order's display number, padded to seven digits
 *
 * It is derived, not stored, so the same order always produces the same
 * reference and no migration is needed. The month comes from `created_at` when the
 * caller has it, otherwise from the time Medusa embeds in every order id (the id
 * is "order_" + a ULID, whose first ten characters are a millisecond timestamp),
 * so even a caller holding only an id gets the right month. The number needs
 * `display_id`; without it the last seven characters of the id stand in.
 *
 * The display number is a running count, so the reference now shows how many orders
 * the store has taken. That is the intended trade for a sequential, readable id.
 * Orders placed before this format display under it too, because it is derived.
 */

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

/** Milliseconds since the epoch encoded in a Medusa id ("order_" + ULID), or null if it is not one. */
const idTimestamp = (id: string): number | null => {
  const time = id.replace(/^[a-z]+_/, "").slice(0, 10).toUpperCase()
  if (time.length < 10) return null
  let ms = 0
  for (const ch of time) {
    const value = CROCKFORD.indexOf(ch)
    if (value < 0) return null
    ms = ms * 32 + value
  }
  return ms
}

export const formatOrderReference = (order: {
  id: string
  display_id?: number | null
  created_at?: string | Date | null
}): string => {
  const created = order.created_at ? new Date(order.created_at).getTime() : NaN
  const ms = Number.isFinite(created) ? created : idTimestamp(order.id)
  const placed = ms === null ? null : new Date(ms + IST_OFFSET_MS)
  const plausible = placed !== null && placed.getUTCFullYear() >= 2020 && placed.getUTCFullYear() < 2100
  const yymm = plausible
    ? `${String(placed!.getUTCFullYear()).slice(-2)}${String(placed!.getUTCMonth() + 1).padStart(2, "0")}`
    : "0000"

  const display = Number(order.display_id)
  const serial = Number.isInteger(display) && display > 0
    ? String(display).padStart(7, "0")
    : order.id.replace(/^[a-z]+_/, "").slice(-7).toUpperCase().padStart(7, "0")

  return `KDZ-${yymm}-${serial}`
}
