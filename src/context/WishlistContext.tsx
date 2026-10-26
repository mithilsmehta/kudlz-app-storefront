"use client"

/**
 * Guests: the wishlist lives in localStorage on this device, so a signed-out
 * visitor can still tap the heart (ProductCard, ProductDetail).
 *
 * Signed in: the account's list on the backend (customer metadata, see
 * /store/customers/me/wishlist) is the source of truth, so the same items show
 * on every device and come back after signing out and in again:
 *
 *   - on sign-in, anything saved as a guest on this device is added to the
 *     account's list, and the merged list replaces the local one;
 *   - each save/remove is sent as a change, so two open devices do not
 *     overwrite each other;
 *   - the list is re-read when the tab becomes visible and every 30s while it
 *     is, so a second device open at the same time catches up;
 *   - on sign-out the local copy is cleared, so the next person on a shared
 *     device does not see it.
 *
 * `ids` is kept as the ordering the customer built it in (most recently saved
 * first) rather than a bare Set, because the wishlist page renders it as a
 * grid and "the thing I just saved" belongs at the top. `ids` is still exposed
 * as a Set so existing callers (`ids.size` on the account page) keep working.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { useAuth } from "@/context/AuthContext"
import { changeAccountWishlist, getAccountWishlist } from "@/lib/api"

const STORAGE_KEY = "kudl_wishlist"
const ACCOUNT_REFRESH_MS = 30_000

interface WishlistContextValue {
  /** Saved product ids, most recently saved first. */
  order: string[]
  /** Same ids as a Set, for membership tests and `.size`. */
  ids: Set<string>
  count: number
  has: (productId: string) => boolean
  add: (productId: string) => void
  remove: (productId: string) => void
  toggle: (productId: string) => void
  clear: () => void
  /**
   * False until the saved list has been read out of localStorage. Callers that
   * render an empty state must wait for this, or a customer with a full
   * wishlist sees "nothing saved yet" flash before hydration.
   */
  isHydrated: boolean
}

const WishlistContext = createContext<WishlistContextValue | undefined>(
  undefined
)

/** Tolerates anything a previous version (or a hand-edited key) may have left. */
const parseStored = (raw: string | null): string[] => {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === "string")
  } catch (e) {
    console.log("Error reading wishlist from storage:", e)
    return []
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [order, setOrder] = useState<string[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  /*
   * Writes are driven by an effect rather than done inline in each mutator, so
   * there is one place that touches storage. It has to be skipped until
   * hydration finishes, though: the first render's state is [], and persisting
   * that would wipe a real saved list before it had been read back.
   */
  const hydrated = useRef(false)

  useEffect(() => {
    try {
      setOrder(parseStored(window.localStorage.getItem(STORAGE_KEY)))
    } finally {
      hydrated.current = true
      setIsHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(order))
    } catch (e) {
      console.log("Error saving wishlist to storage:", e)
    }
  }, [order])

  /*
   * Keeps two open tabs in agreement. Without this, saving an item in one tab
   * and then removing one in another writes the second tab's stale list back
   * over the first tab's change. `storage` only fires in the OTHER tabs, so
   * this cannot loop with the effect above.
   */
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      setOrder(parseStored(event.newValue))
    }

    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  /* ---------------- account sync ---------------- */

  const { user, isLoading: authLoading } = useAuth()
  const userId = user?.id ?? null
  /* Read inside the mutators, so they stay stable callbacks. */
  const accountId = useRef<string | null>(null)
  /* The last settled signed-in id: tells a real sign-out from the first
     render, when auth is still loading and `user` is null for everyone. */
  const lastUserId = useRef<string | null>(null)
  const orderRef = useRef<string[]>([])
  orderRef.current = order

  const pull = useCallback(async () => {
    if (!accountId.current) return
    try {
      const ids = await getAccountWishlist()
      if (accountId.current) setOrder(ids)
    } catch (e) {
      console.log("Error loading account wishlist:", e)
    }
  }, [])

  const push = useCallback((change: { add?: string[]; remove?: string[] }) => {
    if (!accountId.current) return
    changeAccountWishlist(change).catch((e) => console.log("Error saving wishlist:", e))
  }, [])

  useEffect(() => {
    if (authLoading || !isHydrated) return

    if (!userId) {
      accountId.current = null
      if (lastUserId.current) {
        lastUserId.current = null
        setOrder([])
      }
      return
    }

    if (lastUserId.current === userId) return
    lastUserId.current = userId
    accountId.current = userId

    // Signed in on this device: fold the guest list into the account's.
    const local = orderRef.current
    // Read first and write only what is missing, so an ordinary page load is a
    // GET rather than a POST of the whole list (QA BUG-021).
    const sync = getAccountWishlist().then((ids) => {
      const missing = local.filter((id) => !ids.includes(id))
      return missing.length ? changeAccountWishlist({ add: missing }) : ids
    })
    sync
      .then((ids) => {
        if (accountId.current === userId) setOrder(ids)
      })
      .catch((e) => console.log("Error syncing wishlist:", e))
  }, [authLoading, isHydrated, userId])

  useEffect(() => {
    if (!userId) return
    const onVisible = () => {
      if (document.visibilityState === "visible") void pull()
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void pull()
    }, ACCOUNT_REFRESH_MS)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [userId, pull])

  const add = useCallback((productId: string) => {
    if (!productId) return
    setOrder((prev) =>
      prev.includes(productId) ? prev : [productId, ...prev]
    )
    push({ add: [productId] })
  }, [push])

  const remove = useCallback((productId: string) => {
    setOrder((prev) => prev.filter((id) => id !== productId))
    push({ remove: [productId] })
  }, [push])

  const toggle = useCallback((productId: string) => {
    if (!productId) return
    const saved = orderRef.current.includes(productId)
    setOrder((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    )
    push(saved ? { remove: [productId] } : { add: [productId] })
  }, [push])

  const clear = useCallback(() => {
    const all = orderRef.current
    setOrder([])
    if (all.length) push({ remove: all })
  }, [push])

  const ids = useMemo(() => new Set(order), [order])

  const has = useCallback((productId: string) => ids.has(productId), [ids])

  const value = useMemo(
    () => ({
      order,
      ids,
      count: order.length,
      has,
      add,
      remove,
      toggle,
      clear,
      isHydrated,
    }),
    [order, ids, has, add, remove, toggle, clear, isHydrated]
  )

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider")
  return ctx
}
