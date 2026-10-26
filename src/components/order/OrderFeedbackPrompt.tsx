"use client";

import { useState, useEffect } from "react";
import {
  getFeedbackStatus,
  submitOrderFeedback,
  markSkipped,
  FeedbackStatus,
} from "@/lib/orderFeedback";

interface OrderItem {
  product_id: string;
  title: string;
  thumbnail?: string;
}

interface OrderFeedbackPromptProps {
  orderId: string;
  fulfillmentStatus?: string;
  autoOpen?: boolean;
  orderItems?: OrderItem[];
}

export default function OrderFeedbackPrompt({
  orderId,
  fulfillmentStatus,
  autoOpen = false,
  orderItems = [],
}: OrderFeedbackPromptProps) {
  const [status, setStatus] = useState<FeedbackStatus | "loading">("loading");
  const [isOpen, setIsOpen] = useState(autoOpen);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delivery Feedback State
  const [sentiment, setSentiment] = useState<"positive" | "negative">("positive");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [deliveryComment, setDeliveryComment] = useState("");

  // Product Reviews State
  const [productReviews, setProductReviews] = useState<
    Record<string, { rating: number; title: string; body: string }>
  >({});

  const POSITIVE_TAGS = ["Fast delivery", "Great packaging", "Polite courier"];
  const NEGATIVE_TAGS = ["Late delivery", "Damaged packaging", "Missing items"];

  useEffect(() => {
    let isMounted = true;
    getFeedbackStatus(orderId).then((currentStatus) => {
      if (!isMounted) return;
      setStatus(currentStatus);
      if (currentStatus === "pending") {
        const isDelivered =
          fulfillmentStatus === "delivered" ||
          fulfillmentStatus === "partially_delivered";
        if (autoOpen || isDelivered) {
          setIsOpen(true);
        }
      }
    });

    if (orderItems.length > 0) {
      const initialReviews: Record<string, { rating: number; title: string; body: string }> = {};
      orderItems.forEach((item) => {
        // Unrated until the shopper picks stars: a default would publish a
        // review they never gave.
        initialReviews[item.product_id] = { rating: 0, title: "", body: "" };
      });
      setProductReviews(initialReviews);
    }

    return () => {
      isMounted = false;
    };
  }, [orderId, fulfillmentStatus, autoOpen, orderItems]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleProductRatingChange = (productId: string, rating: number) => {
    setProductReviews((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], rating },
    }));
  };

  const handleProductCommentChange = (productId: string, field: "title" | "body", value: string) => {
    setProductReviews((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], [field]: value },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      // Only products the shopper actually rated become reviews.
      const formattedReviews = Object.entries(productReviews)
        .filter(([, rev]) => rev.rating >= 1)
        .map(([productId, rev]) => ({
        product_id: productId,
        rating: rev.rating,
        title: rev.title || undefined,
        body: rev.body || undefined,
      }));

      await submitOrderFeedback(orderId, {
        delivery: {
          sentiment,
          tags: selectedTags,
          comment: deliveryComment || undefined,
        },
        reviews: formattedReviews,
      });

      setStatus("submitted");
      setIsOpen(false);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Failed to submit feedback. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    markSkipped(orderId);
    setStatus("skipped");
    setIsOpen(false);
  };

  if (status === "loading") {
    return null;
  }

  if (status === "unavailable") {
    return null;
  }

  if (status === "submitted") {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
        ✓ Feedback submitted for order {orderId}
      </div>
    );
  }

  return (
    <>
      {status === "skipped" ? (
        <div className="flex items-center justify-between text-xs text-kudlz-faint rounded-xl border border-kudlz-border bg-white px-4 py-2.5">
          <span>Feedback skipped.</span>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="text-kudlz-primary underline font-medium ml-2 hover:opacity-80"
          >
            Rate now
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 rounded-xl border border-kudlz-border bg-white px-4 py-2.5 text-xs font-semibold text-kudlz-ink hover:bg-kudlz-surface transition-colors"
        >
          <span>★</span> Rate Delivery & Products
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-kudlz-primary/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl border border-kudlz-border bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={handleSkip}
              className="absolute right-4 top-4 text-xs font-medium text-kudlz-faint hover:text-kudlz-ink"
            >
              Skip
            </button>

            <div className="mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-kudlz-primary">
                Order Review
              </span>
              <h3 className="mt-1 text-lg font-bold text-kudlz-ink">
                How was your delivery and items?
              </h3>
              <p className="font-mono text-xs text-kudlz-muted mt-0.5">
                {orderId}
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* SECTION 1: Delivery Experience */}
              <div className="rounded-xl border border-kudlz-border p-4 bg-kudlz-surface/50">
                <label className="block text-xs font-semibold text-kudlz-ink mb-2">
                  Delivery Experience
                </label>
                <div className="flex gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => { setSentiment("positive"); setSelectedTags([]); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${
                      sentiment === "positive"
                        ? "bg-[#f2f3f8] border-kudlz-primary text-kudlz-primary"
                        : "border-kudlz-border text-kudlz-muted bg-white"
                    }`}
                  >
                    👍 Positive
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSentiment("negative"); setSelectedTags([]); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${
                      sentiment === "negative"
                        ? "bg-rose-50 border-rose-500 text-rose-800"
                        : "border-kudlz-border text-kudlz-muted bg-white"
                    }`}
                  >
                    👎 Negative
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(sentiment === "positive" ? POSITIVE_TAGS : NEGATIVE_TAGS).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                        selectedTags.includes(tag)
                          ? "bg-kudlz-primary text-white border-kudlz-primary"
                          : "bg-white border-kudlz-border text-kudlz-ink hover:bg-kudlz-surface"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={deliveryComment}
                  onChange={(e) => setDeliveryComment(e.target.value)}
                  placeholder="Optional comments about delivery..."
                  className="w-full rounded-lg border border-kudlz-border bg-white p-2.5 text-xs text-kudlz-ink focus:border-kudlz-primary focus:outline-none"
                />
              </div>

              {/* SECTION 2: Product Reviews */}
              <div className="space-y-4">
                <label className="block text-xs font-semibold text-kudlz-ink">
                  Rate Products in this Order
                </label>
                {orderItems.length === 0 ? (
                  <p className="text-xs text-kudlz-muted italic">No specific items loaded. General order review applies.</p>
                ) : (
                  orderItems.map((item) => {
                    const currentReview = productReviews[item.product_id] || { rating: 0, title: "", body: "" };
                    return (
                      <div key={item.product_id} className="rounded-xl border border-kudlz-border p-3.5 space-y-2 bg-white">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-kudlz-ink truncate max-w-[200px]">
                            {item.title}
                          </span>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleProductRatingChange(item.product_id, star)}
                                className={`text-lg transition-transform hover:scale-110 ${
                                  star <= currentReview.rating ? "text-kudlz-coral" : "text-kudlz-border"
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder="Review title (e.g. Excellent quality)"
                          value={currentReview.title}
                          onChange={(e) => handleProductCommentChange(item.product_id, "title", e.target.value)}
                          className="w-full rounded-lg border border-kudlz-border bg-kudlz-surface px-2.5 py-1.5 text-xs text-kudlz-ink focus:border-kudlz-primary focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          placeholder="Write your review about this product..."
                          value={currentReview.body}
                          onChange={(e) => handleProductCommentChange(item.product_id, "body", e.target.value)}
                          className="w-full rounded-lg border border-kudlz-border bg-kudlz-surface p-2 text-xs text-kudlz-ink focus:border-kudlz-primary focus:outline-none"
                        />
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="flex-1 rounded-xl border border-kudlz-border py-2.5 text-xs font-semibold text-kudlz-muted hover:bg-kudlz-surface"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl bg-kudlz-primary py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Submit Feedback"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}