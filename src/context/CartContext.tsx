"use client"

/** Direct port of apps/mobile-ios/src/context/CartContext.tsx. */

import React, { createContext, useContext, useState, useEffect, useRef } from "react"
import {
  Cart,
  CartItem,
  addToCart as apiAddToCart,
  addSubscriptionItem,
  attachCartToCustomer,
  createCart,
  ensurePlatformFee,
  getAccountCartId,
  getCart,
  getDefaultRegionId,
  getStoredCartId,
  removeCartItem,
  separatePlatformFee,
  setAccountCartId,
  setCartSubscriptionFrequency,
  setStoredCartId,
  subscriptionOfLine,
  updateCartItem,
} from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import { trackEvent } from "@/lib/recommendations"

interface CartContextType {
  cart: Cart | null
  itemCount: number
  isLoading: boolean
  accountCartError: string | null
  accountCartNotice: string | null
  retryAccountCart: () => void
  addToCart: (
    variantId: string,
    quantity?: number,
    productId?: string
  ) => Promise<void>
  /** Adds a Subscribe & Save line (priced by the backend). Needs a signed-in customer. */
  addSubscriptionToCart: (
    variantId: string,
    quantity: number,
    frequencyDays: number,
    productId?: string
  ) => Promise<void>
  /** Changes the delivery frequency of every subscription line in the cart. */
  setSubscriptionFrequency: (frequencyDays: number) => Promise<void>
  updateQuantity: (lineItemId: string, quantity: number) => Promise<void>
  removeItem: (lineItemId: string) => Promise<void>
  /**
   * The line for a variant. `kind` tells a one-time line from a Subscribe &
   * Save line of the same variant — a cart can hold both.
   */
  lineItemForVariant: (variantId: string, kind?: "one_time" | "subscription") => CartItem | undefined
  /**
   * Re-reads the cart from the backend and returns it.
   *
   * The cart is RETURNED, not just pushed into context, because a caller
   * sometimes has to act on the new figures in the same tick — checkout compares
   * the rebuilt total against the one on screen before charging anything, and
   * reading it back out of state would read the value from before this call.
   * Null when there is no cart to read.
   */
  refreshCart: () => Promise<Cart | null>
  resetCart: () => Promise<void>
}

const CartContext = createContext<CartContextType>({
  cart: null,
  itemCount: 0,
  isLoading: true,
  accountCartError: null,
  accountCartNotice: null,
  retryAccountCart: () => {},
  addToCart: async () => {},
  addSubscriptionToCart: async () => {},
  setSubscriptionFrequency: async () => {},
  updateQuantity: async () => {},
  removeItem: async () => {},
  lineItemForVariant: () => undefined,
  refreshCart: async () => null,
  resetCart: async () => {},
})

/**
 * Medusa returns the last-updated line last; keep lines in the order they were
 * added (QA BUG-13). The platform fee line is lifted out of `items` into
 * `platform_fee` here, so no page lists or counts it as a product.
 */
const withStableItemOrder = (raw: Cart | null): Cart | null => {
  const cart = raw ? separatePlatformFee(raw) : raw
  return cart?.items
    ? { ...cart, items: [...cart.items].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "")) }
    : cart
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [cart, setCartState] = useState<Cart | null>(null)
  /*
   * Bumped by every cart write on this device, so a background refresh that
   * started before the write (see "account cart" below) can tell its answer is
   * stale and drop it instead of undoing the customer's change.
   */
  const cartVersion = useRef(0)
  const setCart = (next: Cart | null) => {
    cartVersion.current += 1
    setCartState(withStableItemOrder(next))
  }
  const [isLoading, setIsLoading] = useState(true)
  const [accountCartError, setAccountCartError] = useState<string | null>(null)
  const [accountCartNotice, setAccountCartNotice] = useState<string | null>(null)
  const [migrationRetry, setMigrationRetry] = useState(0)
  const lastMigrationAttempt = useRef("")
  const lastPricingAttempt = useRef("")
  /** The signed-in customer this device's cart has been matched to. */
  const syncedUser = useRef<string | null>(null)
  /** The cart id last recorded as the account's cart. */
  const recordedCart = useRef<string | null>(null)
  const cartIdRef = useRef<string | null>(null)
  const loadingRef = useRef(true)
  const { user, isLoading: authLoading } = useAuth()

  const retryAccountCart = () => {
    lastMigrationAttempt.current = ""
    setMigrationRetry((value) => value + 1)
  }

  const initCart = async () => {
    try {
      const cartId = await getStoredCartId()
      let activeCart: Cart | null = null
      const regionId = await getDefaultRegionId()
      if (cartId) {
        activeCart = await getCart(cartId)
        if (activeCart && regionId && activeCart.region_id !== regionId) {
          // Stale cart from a different region (e.g. before the region fix) — start fresh.
          activeCart = null
        }
      }
      if (!activeCart) {
        activeCart = await createCart(regionId)
      }
      setCart(activeCart)
    } catch (e) {
      console.log("Error initializing cart:", e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    initCart()
  }, [])

  useEffect(() => {
    if (!cart?.id || typeof cart.total === "number" || lastPricingAttempt.current === cart.id) return
    lastPricingAttempt.current = cart.id
    let active = true
    void getCart(cart.id).then((priced) => {
      if (active && priced && typeof priced.total === "number") setCart(priced)
    })
    return () => { active = false }
  }, [cart?.id, cart?.total])

  cartIdRef.current = cart?.id ?? null
  loadingRef.current = isLoading

  /*
   * Platform fee. The backend decides the amount; this asks it to put the fee
   * on whenever the cart is first loaded, gains its first product or loses its
   * last one, and re-reads the cart only if that changed anything. Quantity
   * changes leave the fee alone, so they cost no extra request.
   */
  const hasProducts = Boolean(cart?.items?.length)
  useEffect(() => {
    if (!cart?.id || cart.completed_at) return
    const cartId = cart.id
    const version = cartVersion.current
    let active = true
    ensurePlatformFee(cartId)
      .then(async (changed) => {
        if (!changed || !active) return
        const fresh = await getCart(cartId)
        if (fresh && active && version === cartVersion.current) setCart(fresh)
      })
      .catch((e) => console.log("Error updating platform fee:", e))
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.id, cart?.completed_at, hasProducts])

  /*
   * ============================================================
   * ACCOUNT CART
   * ============================================================
   *
   * A signed-in customer has ONE open cart, recorded on the account
   * (/store/customers/me/active-cart), and every device uses it — so what is
   * added on the phone shows on the laptop, and the cart is still there after
   * signing out and back in.
   *
   *   Sign-in → the account's cart replaces this device's. Anything added here
   *             as a guest first is copied into it (never another customer's
   *             cart, never a checked-out one). No account cart yet → this
   *             device's guest cart is attached to the customer and becomes it.
   *   Signed in → a new cart (e.g. after checkout) is recorded as the
   *             account's; the cart is re-read when the tab becomes visible
   *             again, so another device catches up when the shopper comes
   *             back to it (no timer: an idle tab makes no requests).
   *   Sign-out → this device gets a fresh, empty guest cart, so the next
   *             person on a shared device does not see the account's cart.
   */
  useEffect(() => {
    if (authLoading || !cart?.id) return
    const userId = user?.id ?? null

    if (!userId) {
      // Signed out, or the session expired: drop the account's cart from this device.
      if (syncedUser.current || cart.customer_id) {
        syncedUser.current = null
        recordedCart.current = null
        lastMigrationAttempt.current = ""
        setAccountCartNotice(null)
        setAccountCartError(null)
        void resetCart()
      }
      return
    }

    if (syncedUser.current === userId) return
    const attempt = `${cart.id}:${userId}:${migrationRetry}`
    if (lastMigrationAttempt.current === attempt) return
    lastMigrationAttempt.current = attempt

    const local = cart
    let active = true
    setIsLoading(true)
    setAccountCartError(null)

    const matchAccountCart = async () => {
      try {
        const accountCartId = await getAccountCartId()
        const localIsGuest = !local.customer_id && !local.completed_at
        let finalId = local.id
        let merged = false

        if (accountCartId && accountCartId !== local.id) {
          if (localIsGuest && local.items?.length) {
            for (const item of local.items) {
              if (!item.variant_id) continue
              const subscription = subscriptionOfLine(item)
              if (subscription) {
                await addSubscriptionItem(accountCartId, item.variant_id, item.quantity, subscription.frequency_days)
              } else {
                await apiAddToCart(accountCartId, item.variant_id, item.quantity)
              }
            }
            merged = true
          }
          finalId = accountCartId
        } else if (!accountCartId) {
          if (localIsGuest) {
            await attachCartToCustomer(local.id)
          } else if (local.customer_id !== userId || local.completed_at) {
            finalId = (await createCart(local.region_id, false)).id
          }
          await setAccountCartId(finalId)
        }

        // Already the account's cart and just loaded by initCart: no need to read it again.
        const finalCart = accountCartId === local.id ? local : await getCart(finalId)
        if (!finalCart) throw new Error("Could not load your cart.")
        if (!active) return
        await setStoredCartId(finalCart.id)
        recordedCart.current = finalCart.id
        syncedUser.current = userId
        setCart(finalCart)
        setAccountCartNotice(
          merged
            ? "Items you added before signing in were added to your cart. Please recheck any coupon and your delivery address."
            : null
        )
      } catch (error) {
        if (active) setAccountCartError(error instanceof Error ? error.message : "Could not load your account's cart.")
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void matchAccountCart()
    return () => {
      active = false
      if (lastMigrationAttempt.current === attempt) lastMigrationAttempt.current = ""
    }
    // Scalar deps only: `cart` changes identity on every setCart (the pricing
    // effect above calls it), and re-running mid-sync would copy guest items twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, cart?.id, user?.id, migrationRetry])

  // A new cart made while signed in (after checkout, say) becomes the account's.
  useEffect(() => {
    const userId = user?.id
    if (!userId || syncedUser.current !== userId || !cart?.id) return
    if (cart.customer_id !== userId || recordedCart.current === cart.id) return
    recordedCart.current = cart.id
    setAccountCartId(cart.id).catch((e) => console.log("Error recording account cart:", e))
  }, [cart?.id, cart?.customer_id, user?.id])

  // Another device open on the same account: pick up its changes.
  useEffect(() => {
    const userId = user?.id
    if (!userId) return
    const pull = async () => {
      if (document.visibilityState !== "visible" || loadingRef.current) return
      if (syncedUser.current !== userId) return
      // Checkout prices and pays against the cart on screen; never swap it there.
      if (window.location.pathname.startsWith("/checkout")) return
      const version = cartVersion.current
      try {
        const accountCartId = await getAccountCartId()
        const id = accountCartId ?? cartIdRef.current
        if (!id) return
        const fresh = await getCart(id)
        if (!fresh || version !== cartVersion.current || loadingRef.current) return
        if (fresh.id !== cartIdRef.current) {
          await setStoredCartId(fresh.id)
          recordedCart.current = fresh.id
        }
        setCartState(withStableItemOrder(fresh))
      } catch (e) {
        console.log("Error refreshing account cart:", e)
      }
    }
    const onVisible = () => void pull()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [user?.id])

  const refreshCart = async (): Promise<Cart | null> => {
    if (!cart?.id) return null
    // Checkout re-reads the cart before charging; the fee must be current by then.
    await ensurePlatformFee(cart.id).catch((e) => console.log("Error updating platform fee:", e))
    const updated = await getCart(cart.id)
    if (updated) setCart(updated)
    return updated
  }

  const addToCart = async (
    variantId: string,
    quantity: number = 1,
    productId?: string
  ) => {
    setIsLoading(true)
    try {
      let activeCart = cart
      if (!activeCart?.id) {
        activeCart = await createCart(await getDefaultRegionId())
      }
      const updated = await apiAddToCart(activeCart.id, variantId, quantity)
      setCart(updated)
      if (productId) {
        trackEvent("product_added_to_cart", { productId })
      }
    } catch (e) {
      console.log("Error adding to cart:", e)
      throw e
    } finally {
      setIsLoading(false)
    }
  }

  const addSubscriptionToCart = async (
    variantId: string,
    quantity: number,
    frequencyDays: number,
    productId?: string
  ) => {
    setIsLoading(true)
    try {
      let activeCart = cart
      if (!activeCart?.id) {
        activeCart = await createCart(await getDefaultRegionId())
      }
      await addSubscriptionItem(activeCart.id, variantId, quantity, frequencyDays)
      // The route answers with Medusa's default cart shape; refetch in ours.
      const updated = await getCart(activeCart.id)
      if (updated) setCart(updated)
      if (productId) {
        trackEvent("product_added_to_cart", { productId })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const setSubscriptionFrequency = async (frequencyDays: number) => {
    if (!cart?.id) return
    setIsLoading(true)
    try {
      await setCartSubscriptionFrequency(cart.id, frequencyDays)
      const updated = await getCart(cart.id)
      if (updated) setCart(updated)
    } finally {
      setIsLoading(false)
    }
  }

  const removeItem = async (lineItemId: string) => {
    if (!cart?.id) return
    const cartId = cart.id
    setIsLoading(true)
    try {
      const updated = await removeCartItem(cartId, lineItemId)
      setCart(updated)
    } catch (e) {
      console.log("Error removing item:", e)
      // Re-read from the server rather than leaving whatever is on screen. A
      // failed delete must not leave the UI disagreeing with Medusa about
      // what is in the cart — that is how a removed item appears to come back,
      // or a kept item appears to have vanished.
      const refetched = await getCart(cartId)
      if (refetched) setCart(refetched)
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * The line for a given variant, if that variant is in the cart. The product
   * page uses this to swap "Add to Cart" for "Go to Cart" once the variant on
   * screen is already in the cart — derived from real cart contents rather than
   * from a transient "just added" flag, so it still reads correctly when the
   * customer comes back to the product later.
   */
  const lineItemForVariant = (
    variantId: string,
    kind: "one_time" | "subscription" = "one_time"
  ): CartItem | undefined =>
    cart?.items?.find(
      (item) => item.variant_id === variantId && Boolean(subscriptionOfLine(item)) === (kind === "subscription")
    )

  const updateQuantity = async (lineItemId: string, quantity: number) => {
    if (!cart?.id) return
    if (quantity <= 0) {
      await removeItem(lineItemId)
      return
    }
    setIsLoading(true)
    try {
      const updated = await updateCartItem(cart.id, lineItemId, quantity)
      setCart(updated)
    } catch (e) {
      // Rethrown so the cart page can tell the shopper — a refused "+" (not
      // enough stock) used to fail silently.
      console.log("Error updating quantity:", e)
      throw e
    } finally {
      setIsLoading(false)
    }
  }

  const resetCart = async () => {
    await setStoredCartId(null)
    setCart(null)
    await initCart()
  }

  const itemCount =
    cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        isLoading,
        accountCartError,
        accountCartNotice,
        retryAccountCart,
        addToCart,
        addSubscriptionToCart,
        setSubscriptionFrequency,
        updateQuantity,
        removeItem,
        lineItemForVariant,
        refreshCart,
        resetCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
