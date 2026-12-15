"use client"

/**
 * ============================================================
 * KUDLZ — WISHLIST
 * ============================================================
 *
 * The saved-items screen for the account area, sitting in the same
 * AccountLayout rail as My Account, Orders and My Pets.
 *
 * WHERE THE DATA COMES FROM. The wishlist itself is just a list of product ids
 * (WishlistContext, localStorage — see that file for why it is not on the
 * backend). Everything shown on screen — title, image, brand, price,
 * purchasable variant — is resolved from Medusa through the existing
 * `getProductsByIds`, so a saved item always renders today's price and today's
 * availability rather than a stale copy taken when it was saved.
 *
 * NOT BEHIND useRequireAuth, unlike Orders and Addresses. The heart on the
 * catalogue card and the product page has always been usable while signed out,
 * so the list a guest builds has to be readable too; sending them to /login
 * would strand items they can see themselves saving. Auth still shows through:
 * AccountLayout renders the identity card only for a signed-in customer, and
 * signed-out visitors get a prompt to sign in below the grid.
 *
 * STALE IDS. A product can be deleted or unpublished after it was saved. When
 * the lookup succeeds but comes back short, the missing ids are pruned from
 * the wishlist so the count matches what is on screen. When it comes back
 * EMPTY for a non-empty wishlist, nothing is pruned — that is indistinguishable
 * from the backend being down, and losing someone's saved list to a network
 * blip is far worse than showing a retry.
 */

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { Product, getProductsByIds } from "@/lib/api"
import { getCheapestVariant } from "@/lib/productFacets"

import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import { useCart } from "@/context/CartContext"
import { useWishlist } from "@/context/WishlistContext"

import { Heart, ShoppingBag } from "@/components/icons"

import AccountLayout from "@/components/account/AccountLayout"
import WishlistCard from "@/components/account/WishlistCard"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"

export default function WishlistPage() {
  const { user } = useAuth()
  // The empty state shows the customer's own kind of pet: a dog head for dog-only homes, otherwise the cat.
  const { pets } = useActivePet()
  const onlyDogs = pets.some((p) => p.type === "dog") && !pets.some((p) => p.type === "cat")
  const { addToCart } = useCart()
  const { order, count, remove, isHydrated } = useWishlist()

  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /** Which card is mid-move, so only that button spins. */
  const [movingId, setMovingId] = useState<string | null>(null)

  /* Bumped by Retry to re-run the fetch effect without touching the wishlist. */
  const [reloadKey, setReloadKey] = useState(0)

  /*
   * The ids to fetch, as a stable string. Depending on `order` directly would
   * refetch every product on each removal; keying on the joined ids means the
   * effect only reruns when the SET of saved ids changes, and a removal is
   * handled locally below.
   */
  const idKey = order.join(",")

  /* `remove` in the effect's deps would be honest but noisy — it is a stable
     useCallback. Held in a ref so pruning can call it without re-fetching. */
  const removeRef = useRef(remove)
  removeRef.current = remove

  useEffect(() => {
    if (!isHydrated) return

    const ids = idKey ? idKey.split(",") : []

    if (ids.length === 0) {
      setProducts([])
      setError(null)
      setIsLoading(false)
      return
    }

    let cancelled = false

    setIsLoading(true)

    const load = async () => {
      try {
        /* Resolves in the order the ids were passed, which is the customer's
           own most-recent-first ordering — no re-sorting needed here. */
        const found = await getProductsByIds(ids)

        if (cancelled) return

        if (found.length === 0) {
          /* Ambiguous: every product gone, or the request failed.
             getProductsByIds swallows its own errors and returns [], so this
             is the only signal available. Treated as a failure — see the note
             at the top of this file. */
          setError(
            "We couldn't load your saved items just now. Please try again.",
          )
          setProducts([])
          return
        }

        setError(null)
        setProducts(found)

        if (found.length < ids.length) {
          const alive = new Set(found.map((p) => p.id))
          ids
            .filter((id) => !alive.has(id))
            .forEach((id) => removeRef.current(id))
        }
      } catch (e) {
        console.log("Error loading wishlist products:", e)
        if (!cancelled) {
          setError(
            "We couldn't load your saved items just now. Please try again.",
          )
          setProducts([])
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [idKey, isHydrated, reloadKey])

  /**
   * Remove without buying. The grid is updated locally as well as in the
   * context so the card disappears immediately rather than after a refetch.
   */
  const handleRemove = useCallback(
    (productId: string) => {
      remove(productId)
      setProducts((prev) => prev.filter((p) => p.id !== productId))
    },
    [remove],
  )

  /**
   * Move to cart: add the first variant, then drop it from the wishlist. The
   * removal only happens if the add SUCCEEDED — a failed add that still
   * cleared the wishlist would lose the item entirely.
   */
  const handleMoveToCart = useCallback(
    async (product: Product) => {
      const variantId = getCheapestVariant(product)?.id
      if (!variantId) return

      setMovingId(product.id)
      setError(null)

      try {
        await addToCart(variantId, 1, product.id)
        handleRemove(product.id)
      } catch (e) {
        console.log("Error moving wishlist item to cart:", e)
        setError(
          `We couldn't add ${product.title} to your cart. Please try again.`,
        )
      } finally {
        setMovingId(null)
      }
    },
    [addToCart, handleRemove],
  )

  const displayName =
    user && (user.first_name || user.last_name)
      ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
      : undefined

  /* Hydration counts as loading: until localStorage has been read there is no
     way to tell an empty wishlist from an unread one. */
  const showSpinner = !isHydrated || isLoading
  const showEmpty = !showSpinner && !error && count === 0

  return (
    <div className="bg-kudlz-bg">
      <AccountLayout name={displayName} email={user?.email}>
        {/* ==================================================
            HEADING
           ================================================== */}

        <header className="account-page-head"><span className="tag">Saved with love</span><h1>Wishlist<span>.</span></h1><p>A few favorites for your favorite companion. Ready when you are.</p></header>

        <p
          className="
            mt-1.5

            text-[14px]

            text-[#8283ae]
          "
        >
          {showSpinner
            ? "Loading your saved items…"
            : count === 0
              ? "Nothing saved yet"
              : `${count} item${count === 1 ? "" : "s"} saved`}
        </p>

        <ErrorBanner message={error} />

        {error && (
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="
              mt-3

              rounded-full

              border
              border-[#d6d6e4]

              px-4
              py-2

              text-[13px]
              font-semibold

              text-kudlz-primary

              transition-colors

              hover:bg-[#f2f3f8]
            "
          >
            Try again
          </button>
        )}

        {/* ==================================================
            LOADING
           ================================================== */}

        {showSpinner && (
          <div className="flex justify-center py-16">
            <Spinner
              className="h-7 w-7 text-[#7778a7]"
              label="Loading wishlist"
            />
          </div>
        )}

        {/* ==================================================
            EMPTY
           ================================================== */}

        {showEmpty && (
          <div className="account-empty mt-6">
            <span
              className="
                flex
                h-28
                w-28
                items-center
                justify-center

                rounded-full

                bg-[#f2f3f8]
              "
              aria-hidden="true"
            >
              <img src={onlyDogs ? "/profile-design/pets/dog-head.webp" : "/profile-design/pets/cat-head.webp"} alt="" width={110} height={110} />
            </span>

            <h2
              className="
                mt-4

                font-display
                text-[18px]
                font-semibold

                text-kudlz-primary
              "
            >
              Your wishlist is empty
            </h2>

            <p
              className="
                mt-1.5

                max-w-[340px]

                text-[14px]
                leading-6

                text-[#8283ae]
              "
            >
              Tap the heart on any product to save it here for later.
            </p>

            <Link
              href="/products"
              className="
                mt-6

                inline-flex
                h-11
                items-center
                justify-center
                gap-2

                rounded-[12px]

                bg-kudlz-primary

                px-7

                text-[14px]
                font-semibold

                text-white

                transition-colors

                hover:bg-kudlz-dark
              "
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Start shopping
            </Link>
          </div>
        )}

        {/* ==================================================
            SAVED ITEMS
           ================================================== */}

        {!showSpinner && products.length > 0 && (
          <div
            className="
              mt-6

              grid
              grid-cols-2
              gap-3.5

              sm:gap-4

              lg:grid-cols-3

              xl:grid-cols-4
            "
          >
            {products.map((product) => (
              <WishlistCard
                key={product.id}
                product={product}
                isMoving={movingId === product.id}
                onMoveToCart={() => handleMoveToCart(product)}
                onRemove={() => handleRemove(product.id)}
              />
            ))}
          </div>
        )}

        {/* ==================================================
            SIGNED-OUT NOTE
           ==================================================
            The list works signed out — this only explains why it is tied to
            this device, rather than blocking anything. */}

        {!user && !showSpinner && (
          <p
            className="
              mt-8

              text-[13px]
              leading-5

              text-[#9495ba]
            "
          >
            Your wishlist is saved on this device.{" "}
            <Link
              href="/login?next=/wishlist"
              className="font-semibold text-kudlz-primary underline underline-offset-2"
            >
              Sign in
            </Link>{" "}
            to check out faster and keep track of your orders.
          </p>
        )}
      </AccountLayout>
    </div>
  )
}
