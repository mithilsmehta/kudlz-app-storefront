/**
 * Low-stock wording and the "wanted more than we have" beacon, shared by the
 * product page and the cart.
 *
 * Stock is the variant's `inventory_quantity` from the Store API — what is
 * available to this sales channel across every warehouse, the same figure
 * Medusa checks when a line is added or raised — and only counts when Medusa
 * tracks the variant without backorders (see maxOrderQuantity in ./api).
 */

import { apiRequest, getOrCreateSessionId, maxOrderQuantity, type ProductVariant } from "@/lib/api"

/** "Only N left" shows at or below this many units. */
export const LOW_STOCK_THRESHOLD = 10

/** Units left when the variant is tracked and low (1–10), else null. */
export const lowStockCount = (variant: ProductVariant | null | undefined): number | null => {
  const max = maxOrderQuantity(variant)
  if (!Number.isFinite(max) || (variant?.inventory_quantity ?? 0) <= 0) return null
  return max <= LOW_STOCK_THRESHOLD ? max : null
}

export const lowStockLabel = (count: number) => `Only ${count} left in stock`

/** Shown when "+" would go past the stock limit. */
export const stockLimitMessage = (available: number, inCart = 0) =>
  available <= 0
    ? "Sorry, this item is out of stock right now."
    : inCart > 0
      ? `Only ${available} available — ${inCart} already in your cart.`
      : `Only ${available} available.`

/** Medusa's refusal when a line asks for more than is in stock. */
export const isStockError = (error: unknown) =>
  error instanceof Error && /required inventory|insufficient inventory/i.test(error.message)

/**
 * Tells the backend a shopper wanted `requestedQuantity` in total. The backend
 * re-reads stock and only records a real shortfall, and answers with the units
 * available now — or null when it could not say — so the cart can name the
 * real limit. Never throws: the shopper's tap must not fail because of it.
 */
export const reportStockShortfall = async (
  variantId: string,
  requestedQuantity: number,
  source: "product_page" | "cart",
): Promise<number | null> => {
  try {
    const data = await apiRequest<{ available: number | null }>("/store/stock-shortfalls", {
      method: "POST",
      body: JSON.stringify({
        variant_id: variantId,
        requested_quantity: requestedQuantity,
        session_id: await getOrCreateSessionId(),
        source,
      }),
    })
    return typeof data?.available === "number" ? data.available : null
  } catch {
    return null
  }
}
