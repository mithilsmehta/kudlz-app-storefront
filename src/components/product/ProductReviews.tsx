"use client"

/**
 * "Ratings & reviews" — the review block below the product detail: average
 * score and per-star distribution, the shopper's own review, the form to
 * write one, and the published reviews with their photos and videos.
 *
 * Everything shown comes from the real, moderated review pipeline (Medusa's
 * kudlz-feedback module — see lib/api.ts's fetchProductReviews). Real,
 * published reviews are also the only data this storefront uses for
 * Review/AggregateRating JSON-LD (page.tsx), so the numbers shoppers see and
 * the numbers crawlers see come from one source. With no reviews yet the
 * block says so plainly rather than showing an invented score.
 *
 * The first page arrives from the server render (`initial`); the client then
 * refetches once signed-in state is known, because the shopper's own review —
 * including one still awaiting moderation — needs their token.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import {
  deleteProductReview,
  fetchProductReviews,
  hasPurchasedProduct,
  type OwnProductReview,
  type ProductReview,
  type ProductReviewSummary,
  type ReviewSort,
} from "@/lib/api"
import { formatReviewDate } from "@/lib/reviews"
import { useAuth } from "@/context/AuthContext"
import StarRating from "@/components/product/StarRating"
import ReviewForm from "@/components/product/reviews/ReviewForm"
import ReviewMediaGallery from "@/components/product/reviews/ReviewMediaGallery"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorBanner from "@/components/ErrorBanner"
import SuccessBanner from "@/components/SuccessBanner"
import Spinner from "@/components/Spinner"
import { BadgeCheck, Clock, MessageCircle, ShoppingBag, Trash2, XCircle } from "@/components/icons"

const PAGE_SIZE = 5

const SORT_LABELS: Record<ReviewSort, string> = {
  newest: "Newest",
  highest: "Highest rated",
  lowest: "Lowest rated",
}

type Distribution = NonNullable<ProductReviewSummary["distribution"]>

const EMPTY_DISTRIBUTION: Distribution = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }

export default function ProductReviews({
  productId,
  initial,
  className = "",
}: {
  productId: string
  /** Server-rendered first page, so the summary is in the initial HTML. */
  initial?: ProductReviewSummary | null
  className?: string
}) {
  const t = usePageCopy("shop")
  const uid = useId()
  const pathname = usePathname()
  const { user, isLoading: authLoading } = useAuth()

  const [count, setCount] = useState(initial?.count ?? 0)
  const [average, setAverage] = useState(initial?.average_rating ?? 0)
  const [distribution, setDistribution] = useState<Distribution>(initial?.distribution ?? EMPTY_DISTRIBUTION)
  const [reviews, setReviews] = useState<ProductReview[]>(initial?.reviews?.slice(0, PAGE_SIZE) ?? [])
  const [hasMore, setHasMore] = useState((initial?.count ?? 0) > Math.min(PAGE_SIZE, initial?.reviews?.length ?? 0))
  const [own, setOwn] = useState<OwnProductReview | null>(null)
  const [sort, setSort] = useState<ReviewSort>("newest")

  const [loading, setLoading] = useState(!initial)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [writing, setWriting] = useState(false)
  /** Only buyers may review — same rule as the iOS app. */
  const [purchase, setPurchase] = useState<"checking" | "yes" | "no" | "error">("checking")
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const request = useRef(0)
  const ownCardRef = useRef<HTMLDivElement>(null)

  const load = useCallback(
    async (nextSort: ReviewSort, offset: number) => {
      const id = ++request.current
      const data = await fetchProductReviews(productId, { sort: nextSort, limit: PAGE_SIZE, offset })
      if (id !== request.current) return // superseded by a newer sort / product
      setCount(data.count)
      setAverage(data.average_rating)
      setDistribution(data.distribution ?? EMPTY_DISTRIBUTION)
      setHasMore(Boolean(data.has_more))
      setOwn(data.viewer_review ?? null)
      setReviews((prev) => (offset === 0 ? data.reviews : [...prev, ...data.reviews]))
    },
    [productId],
  )

  const reload = useCallback(
    async (nextSort: ReviewSort) => {
      setLoading(true)
      setLoadError(null)
      try {
        await load(nextSort, 0)
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : t("shop.reviews.load-error", "Reviews could not be loaded."))
      } finally {
        setLoading(false)
      }
    },
    [load],
  )

  // Once we know who is looking — and again if they sign in or out.
  useEffect(() => {
    if (authLoading) return
    reload(sort)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, user?.id, authLoading])

  const checkPurchase = useCallback(async () => {
    if (!user) return
    setPurchase("checking")
    try {
      setPurchase((await hasPurchasedProduct(productId)) ? "yes" : "no")
    } catch {
      setPurchase("error")
    }
  }, [productId, user])

  useEffect(() => {
    if (!authLoading && user) checkPurchase()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, user?.id, authLoading])

  const onSort =(next: ReviewSort) => {
    setSort(next)
    reload(next)
  }

  const onLoadMore = async () => {
    setLoadingMore(true)
    setLoadError(null)
    try {
      await load(sort, reviews.length)
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("shop.reviews.more-error", "More reviews could not be loaded."))
    } finally {
      setLoadingMore(false)
    }
  }

  const onSubmitted = (review: OwnProductReview) => {
    setWriting(false)
    setOwn(review)
    setNotice(
      review.status === "published"
        ? t("shop.reviews.thanks-live", "Thanks, your review is live.")
        : t("shop.reviews.thanks-pending", "Thanks, your review has been received and will appear once our team has checked it."),
    )
    // Pull in the new summary (a published review changes the average).
    if (review.status === "published") reload(sort)
    requestAnimationFrame(() => ownCardRef.current?.focus())
  }

  const onDelete = async () => {
    if (!own) return
    setConfirmDelete(false)
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteProductReview(productId, own.id)
      setOwn(null)
      setNotice(t("shop.reviews.deleted", "Your review has been deleted."))
      reload(sort)
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : t("shop.reviews.delete-error", "Your review could not be deleted."))
    } finally {
      setDeleting(false)
    }
  }

  const reviewerName = displayName(user?.first_name, user?.last_name)
  const visibleReviews = own ? reviews.filter((r) => r.id !== own.id) : reviews
  const loginHref = `/login?next=${encodeURIComponent(`${pathname}#product-reviews`)}`

  const writeButton = !own && !writing && (
    !user ? (
      <Link prefetch={false} href={loginHref} className={primaryButton}>
        {t("shop.reviews.sign-in", "Sign in to write a review")}
      </Link>
    ) : purchase === "checking" ? null : purchase === "no" ? (
      <div className="flex items-start gap-2.5 text-[13px] leading-[1.6] text-[#5d5e96]">
        <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-[#8283ae]" aria-hidden="true" />
        <p>
          {t(
            "shop.reviews.buyers-only",
            "Only customers who have bought this product can review it. Once you have ordered it, you can share how it went here.",
          )}
        </p>
      </div>
    ) : purchase === "error" ? (
      <p className="text-[13px] text-[#9d4f49]">
        {t("shop.reviews.purchase-check-error", "We couldn't check your orders for this product.")}{" "}
        <button type="button" onClick={checkPurchase} className="font-bold underline underline-offset-2">
          {t("shop.reviews.try-again", "Try again")}
        </button>
      </p>
    ) : (
      <button
        type="button"
        onClick={() => {
          setNotice(null)
          setWriting(true)
        }}
        className={primaryButton}
      >
        {t("shop.reviews.write", "Write a review")}
      </button>
    )
  )

  return (
    <section className={className} aria-labelledby={`${uid}-heading`}>
      <h2
        id={`${uid}-heading`}
        className="
          font-display
          text-[16px]
          font-bold
          tracking-[-0.01em]

          text-kudlz-primary

          md:text-[17.5px]
        "
      >
        {t("shop.reviews.heading", "Ratings & reviews")}
      </h2>

      {/* ========================================================
          SUMMARY  /  EMPTY STATE
         ======================================================== */}

      {count > 0 ? (
        <div className="mt-4 grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
          <div>
            <p className="font-display text-[34px] font-bold leading-none text-kudlz-primary">{average.toFixed(1)}</p>
            <div className="mt-2">
              <StarRating rating={average} className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1.5 text-[12px] text-[#8283ae]">
              {t("shop.reviews.based-on", "Based on")} {count.toLocaleString("en-IN")} {count === 1 ? t("shop.reviews.review", "review") : t("shop.reviews.reviews", "reviews")}
            </p>
          </div>

          <ul className="max-w-[420px] space-y-1.5" aria-label={t("shop.reviews.distribution", "Rating distribution")}>
            {(["5", "4", "3", "2", "1"] as const).map((star) => {
              const n = distribution[star] ?? 0
              const pct = count ? Math.round((n / count) * 100) : 0
              return (
                <li
                  key={star}
                  className="grid grid-cols-[34px_minmax(0,1fr)_34px] items-center gap-2.5"
                  aria-label={`${star} star: ${n} ${n === 1 ? "review" : "reviews"} (${pct}%)`}
                >
                  <span className="text-[12.5px] font-semibold text-[#414284]" aria-hidden="true">
                    {star} ★
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-[#e8e8f0]" aria-hidden="true">
                    <span className="block h-full rounded-full bg-[#ff7b00]" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="text-right text-[12px] text-[#8283ae]" aria-hidden="true">
                    {n}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        !loading &&
        !loadError && (
          <div className="mt-4 flex items-start gap-3 rounded-[13px] border border-dashed border-[#d9dae7] bg-[#f2f3f8] px-5 py-4">
            <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-kudlz-coral-ink" aria-hidden="true" />
            <div>
              <p className="text-[13.5px] font-bold text-kudlz-primary">{t("shop.reviews.none", "No reviews yet")}</p>
              <p className="mt-0.5 text-[13px] leading-[1.6] text-[#5d5e96]">
                {t("shop.reviews.none-line", "Tried this with your pet? Be the first to share how it went.")}
              </p>
            </div>
          </div>
        )
      )}

      <SuccessBanner message={notice} />

      {writeButton && <div className="mt-4">{writeButton}</div>}

      {/* ========================================================
          WRITE A REVIEW
         ======================================================== */}

      {writing && user && (
        <div className="mt-5">
          <ReviewForm
            productId={productId}
            reviewerName={reviewerName}
            onSubmitted={onSubmitted}
            onCancel={() => setWriting(false)}
          />
        </div>
      )}

      {/* ========================================================
          YOUR REVIEW — whatever its moderation status
         ======================================================== */}

      {own && (
        <div
          ref={ownCardRef}
          tabIndex={-1}
          className="mt-5 rounded-[13px] border border-[#d9dae7] bg-[#f2f3f8] px-5 py-4 outline-none"
          aria-label={t("shop.reviews.yours", "Your review")}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#5f6097]">{t("shop.reviews.yours", "Your review")}</p>
            <OwnStatus review={own} />
          </div>
          <ReviewBody review={own} />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={deleting}
              className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#9d4f49] hover:underline disabled:opacity-60"
            >
              {deleting ? <Spinner className="h-3.5 w-3.5 text-[#9d4f49]" label={t("shop.reviews.deleting", "Deleting review")} /> : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              {t("shop.reviews.delete", "Delete review")}
            </button>
          </div>
          <ErrorBanner message={deleteError} />
        </div>
      )}

      {/* ========================================================
          THE REVIEWS
         ======================================================== */}

      {count > 1 && (
        <div className="mt-6 flex items-center justify-end gap-2">
          <label htmlFor={`${uid}-sort`} className="text-[12.5px] font-semibold text-[#52538f]">
            {t("shop.reviews.sort-by", "Sort by")}
          </label>
          <select
            id={`${uid}-sort`}
            value={sort}
            onChange={(e) => onSort(e.target.value as ReviewSort)}
            className="h-9 rounded-[10px] border border-[#e3e4ed] bg-white px-3 text-[13px] font-medium text-[#101264] outline-none focus:border-[#4e508d] focus:ring-2 focus:ring-[#4e508d]/10"
          >
            {(Object.keys(SORT_LABELS) as ReviewSort[]).map((key) => (
              <option key={key} value={key}>
                {key === "newest" ? t("shop.reviews.sort-newest", SORT_LABELS[key]) : key === "highest" ? t("shop.reviews.sort-highest", SORT_LABELS[key]) : t("shop.reviews.sort-lowest", SORT_LABELS[key])}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading && reviews.length === 0 ? (
        <div className="mt-6 flex justify-center py-6">
          <Spinner className="h-5 w-5 text-kudlz-coral-ink" label={t("shop.reviews.loading", "Loading reviews")} />
        </div>
      ) : (
        visibleReviews.length > 0 && (
          <ul className={`mt-4 space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
            {visibleReviews.map((review) => (
              <li key={review.id} className="rounded-[13px] border border-[#e3e3ed] bg-white px-5 py-4">
                <ReviewBody review={review} />
              </li>
            ))}
          </ul>
        )
      )}

      {loadError && (
        <div className="mt-4">
          <ErrorBanner message={loadError} />
          <button
            type="button"
            onClick={() => (reviews.length ? onLoadMore() : reload(sort))}
            className="mt-2 text-[13px] font-semibold text-kudlz-coral-ink hover:underline"
          >
            {t("shop.reviews.try-again", "Try again")}
          </button>
        </div>
      )}

      {hasMore && !loading && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="flex h-[42px] items-center gap-2 rounded-[11px] border border-[#e3e4ed] bg-white px-5 text-[13.5px] font-bold text-[#2f3179] transition-colors hover:border-[#bbbbd3] disabled:opacity-60"
          >
            {loadingMore && <Spinner className="h-4 w-4 text-kudlz-coral-ink" label={t("shop.reviews.loading-more", "Loading more reviews")} />}
            {t("shop.reviews.show-more", "Show more reviews")}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title={t("shop.reviews.delete-title", "Delete your review?")}
        message={t("shop.reviews.delete-message", "Your rating, review and any photos or videos will be removed. You can write a new review afterwards.")}
        confirmLabel={t("shop.reviews.delete-confirm", "Delete")}
        destructive
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </section>
  )
}

const primaryButton = `
  inline-flex
  h-[44px]
  items-center
  justify-center

  rounded-[11px]

  bg-kudlz-coral

  px-5

  text-[13.5px]
  font-bold
  text-kudlz-primary

  shadow-[0_5px_14px_rgba(255,123,0,0.24)]

  transition-all

  hover:bg-[#ff7b00]

  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-kudlz-coral
  focus-visible:ring-offset-2
`

/** Same rule as the backend: "Priya S.", or a neutral fallback. */
function displayName(first?: string, last?: string): string {
  const f = (first || "").trim()
  const l = (last || "").trim()
  if (!f && !l) return "KUDLZ customer"
  if (!f) return `${l.charAt(0).toUpperCase()}.`
  return l ? `${f} ${l.charAt(0).toUpperCase()}.` : f
}

function ReviewBody({ review }: { review: ProductReview }) {
  const t = usePageCopy("shop")
  const name = review.reviewer_name || "KUDLZ customer"
  const date = formatReviewDate(review.created_at)

  return (
    <article>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <StarRating rating={review.rating} className="h-3.5 w-3.5" />
        {review.title && <h3 className="text-[13.5px] font-bold text-kudlz-primary">{review.title}</h3>}
      </div>

      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#8283ae]">
        <span className="font-semibold text-[#414284]">{name}</span>
        {date && (
          <>
            <span aria-hidden="true">·</span>
            <time dateTime={review.created_at}>{date}</time>
          </>
        )}
        {review.verified_purchase && (
          <span className="inline-flex items-center gap-1 font-semibold text-[#3f8a55]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t("shop.reviews.verified", "Verified purchase")}
          </span>
        )}
      </p>

      {review.body && (
        <p className="mt-2.5 max-w-[900px] whitespace-pre-line break-words text-[13.5px] leading-[1.7] text-[#414284]">
          {review.body}
        </p>
      )}

      <ReviewMediaGallery media={review.media ?? []} reviewerName={name} />

      {review.admin_response && (
        <div className="mt-3 rounded-[10px] border-l-[3px] border-kudlz-coral bg-[#f2f3f8] px-3.5 py-2.5">
          <p className="text-[12px] font-bold text-[#5f6097]">{t("shop.reviews.response", "Response from KUDLZ")}</p>
          <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.6] text-[#414284]">{review.admin_response}</p>
        </div>
      )}
    </article>
  )
}

function OwnStatus({ review }: { review: OwnProductReview }) {
  const t = usePageCopy("shop")
  if (review.status === "published") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f3f8] px-2.5 py-1 text-[11.5px] font-bold text-[#3f8a55]">
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
        {t("shop.reviews.published", "Published")}
      </span>
    )
  }
  if (review.status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f3f8] px-2.5 py-1 text-[11.5px] font-bold text-[#9d4f49]">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {t("shop.reviews.not-published", "Not published")}{review.moderation_reason ? `: ${review.moderation_reason}` : ""}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f3f8] px-2.5 py-1 text-[11.5px] font-bold text-[#6f70a2]">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      {t("shop.reviews.awaiting", "Awaiting approval — only you can see this")}
    </span>
  )
}
