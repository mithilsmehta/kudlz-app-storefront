/**
 * Review form rules, restated from the backend so a shopper is told about a
 * too-large video before spending a minute uploading it.
 *
 * The backend is what enforces these (apps/backend/src/lib/product-reviews/
 * media.ts and validation.ts) — if the two ever disagree, the server's answer
 * is shown as the error, so a drift here costs a slower message, not a hole.
 */

export const REVIEW_TITLE_MAX = 120
export const REVIEW_BODY_MIN = 10
export const REVIEW_BODY_MAX = 2000

export const REVIEW_MEDIA = {
  image: {
    maxBytes: 5 * 1024 * 1024,
    maxCount: 6,
    mimes: ["image/jpeg", "image/png", "image/webp"],
  },
  video: {
    maxBytes: 25 * 1024 * 1024,
    maxCount: 2,
    mimes: ["video/mp4", "video/quicktime", "video/webm"],
  },
} as const

/** For the file input's `accept`. */
export const REVIEW_MEDIA_ACCEPT = [...REVIEW_MEDIA.image.mimes, ...REVIEW_MEDIA.video.mimes, ".mov"].join(",")

export const REVIEW_MEDIA_HINT = "JPEG, PNG or WebP photos up to 5MB · MP4, MOV or WebM videos up to 25MB"

export type ReviewMediaKind = "image" | "video"

/** Classifies a picked file by its declared type; null means "not accepted". */
export function reviewMediaKind(file: File): ReviewMediaKind | null {
  const mime = file.type.toLowerCase()
  if ((REVIEW_MEDIA.image.mimes as readonly string[]).includes(mime)) return "image"
  if ((REVIEW_MEDIA.video.mimes as readonly string[]).includes(mime)) return "video"
  // Some browsers report .mov as an empty type.
  if (!mime && /\.mov$/i.test(file.name)) return "video"
  return null
}

export const formatMB = (bytes: number) => `${Math.round(bytes / (1024 * 1024))}MB`

/** "7 Oct 2026". */
export function formatReviewDate(iso?: string): string {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  // Fixed to IST so the server (UTC) and the browser render the same day — no hydration mismatch.
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
}

/** Same rule as the backend: "Priya S.", or a neutral fallback. */
export function reviewerDisplayName(first?: string | null, last?: string | null): string {
  const f = (first || "").trim()
  const l = (last || "").trim()
  if (!f && !l) return "KUDLZ customer"
  if (!f) return `${l.charAt(0).toUpperCase()}.`
  return l ? `${f} ${l.charAt(0).toUpperCase()}.` : f
}
