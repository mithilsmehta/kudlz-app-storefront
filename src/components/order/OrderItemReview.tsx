"use client"

/**
 * The review line under an item on the order page — port of
 * apps/mobile-ios/src/components/orders/OrderItemReview.tsx.
 *
 * Shows the customer's own review of the product when they have written one
 * (stars and moderation status, linking to the product's reviews), otherwise
 * "Write a review", which opens the same form as the product page inline below
 * the item.
 *
 * The customer's review is read from the product's review endpoint, which
 * returns it as `viewer_review` whatever its moderation status.
 *
 * Renders as grid children of the order item row (thumb | info | price): the
 * pill sits under the info column, the form spans the full row so it has room
 * on a phone.
 */

import Link from "next/link"
import { useEffect, useState } from "react"

import { fetchProductReviews, type OwnProductReview } from "@/lib/api"
import StarRating from "@/components/product/StarRating"
import ReviewForm from "@/components/product/reviews/ReviewForm"
import { ChevronRight, Star } from "@/components/icons"

const STATUS: Record<OwnProductReview["status"], { label: string; colour: string }> = {
  published: { label: "Published", colour: "#3f8a55" },
  pending_moderation: { label: "Awaiting approval", colour: "#a86516" },
  rejected: { label: "Not published", colour: "#9d4f49" },
}

export default function OrderItemReview({
  productId,
  productHandle,
  reviewerName,
}: {
  productId: string
  productHandle?: string | null
  reviewerName: string
}) {
  const [own, setOwn] = useState<OwnProductReview | null>(null)
  const [loading, setLoading] = useState(true)
  const [writing, setWriting] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchProductReviews(productId, { limit: 1 })
      .then((data) => {
        if (!cancelled) setOwn(data.viewer_review ?? null)
      })
      .catch(() => {
        if (!cancelled) setOwn(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [productId])

  if (loading) return null

  if (own) {
    const status = STATUS[own.status] ?? STATUS.published
    const pill = (
      <>
        <span className="text-[12px] font-semibold text-kudlz-subtle">Your review</span>
        <StarRating rating={own.rating} className="h-3 w-3" />
        <span className="text-[12px] font-semibold" style={{ color: status.colour }}>
          {status.label}
        </span>
        {productHandle && <ChevronRight className="h-3.5 w-3.5 text-kudlz-muted" aria-hidden="true" />}
      </>
    )
    const pillClass =
      "col-start-2 col-span-2 mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-kudlz-surface px-3 py-1.5"
    return productHandle ? (
      <Link
        href={`/product/${productHandle}#product-reviews`}
        className={`${pillClass} transition-opacity hover:opacity-75`}
        aria-label={`Your review, ${own.rating} out of 5, ${status.label}. Open product.`}
      >
        {pill}
      </Link>
    ) : (
      <span className={pillClass}>{pill}</span>
    )
  }

  return (
    <>
      {!writing && (
        <button
          type="button"
          onClick={() => setWriting(true)}
          className="col-start-2 col-span-2 mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-kudlz-coral/30 bg-kudlz-coral-light px-3 py-1.5 text-[13px] font-semibold text-kudlz-coral-ink transition-opacity hover:opacity-80"
        >
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          Write a review
        </button>
      )}

      {writing && (
        <div className="col-span-3 mt-3">
          <ReviewForm
            productId={productId}
            reviewerName={reviewerName}
            onSubmitted={(review) => {
              setWriting(false)
              setOwn(review)
            }}
            onCancel={() => setWriting(false)}
          />
        </div>
      )}
    </>
  )
}
