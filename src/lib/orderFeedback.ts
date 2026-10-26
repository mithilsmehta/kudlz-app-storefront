"use client";

import { apiRequest } from "@/lib/api";

export type FeedbackStatus = "pending" | "submitted" | "skipped" | "unavailable";

interface FeedbackAvailability {
  available: boolean;
  status: "pending" | "completed" | "expired";
  feedback_token?: string;
}

function getFeedbackTokenFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("feedback_token");
}

const tokenKey = (orderId: string) => `feedback_token_${orderId}`;

const getStoredFeedbackToken = (orderId: string): string | null =>
  typeof window === "undefined" ? null : localStorage.getItem(tokenKey(orderId));

const storeFeedbackToken = (orderId: string, token: string | null): void => {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(tokenKey(orderId), token);
  } else {
    localStorage.removeItem(tokenKey(orderId));
  }
};

export async function getFeedbackStatus(orderId: string): Promise<FeedbackStatus> {
  if (typeof window === "undefined") return "unavailable";

  // Locally skipped takes priority over anything the backend says, so a
  // customer who dismissed the prompt doesn't see it pop back open.
  const skipped = localStorage.getItem(`feedback_status_${orderId}`);
  if (skipped === "skipped") return "skipped";

  const urlToken = getFeedbackTokenFromUrl();
  const qs = urlToken ? `?feedback_token=${encodeURIComponent(urlToken)}` : "";

  try {
    const data = await apiRequest<FeedbackAvailability>(
      `/store/orders/${orderId}/feedback${qs}`,
    );

    if (data.feedback_token) {
      storeFeedbackToken(orderId, data.feedback_token);
    }

    if (data.status === "completed") return "submitted";
    if (data.status === "expired") return "unavailable"; // nothing left to do
    return data.available ? "pending" : "submitted";
  } catch {
    // No feedback request exists for this order yet (404) — order isn't
    // delivered, not signed in (401), or a real network error. Either way,
    // there's nothing to show, so hide the button rather than showing it.
    return "unavailable";
  }
}

export function markSkipped(orderId: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(`feedback_status_${orderId}`, "skipped");
}

export async function submitOrderFeedback(
  orderId: string,
  feedbackData: {
    delivery: {
      sentiment: "positive" | "negative";
      tags?: string[];
      comment?: string;
    };
    reviews: Array<{
      product_id: string;
      rating: number;
      title?: string;
      body?: string;
      photo_urls?: string[];
    }>;
  },
) {
  const token = getFeedbackTokenFromUrl() ?? getStoredFeedbackToken(orderId);

  const result = await apiRequest<{
    message: string;
    feedback_request_id: string;
    result: any;
  }>(`/store/orders/${orderId}/feedback`, {
    method: "POST",
    body: JSON.stringify({
      ...feedbackData,
      feedback_token: token || undefined,
    }),
  });

  if (typeof window !== "undefined") {
    localStorage.setItem(`feedback_status_${orderId}`, "submitted");
    storeFeedbackToken(orderId, null);
  }

  return result;
}