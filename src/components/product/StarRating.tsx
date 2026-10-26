/**
 * Five-star row. Renders a half-filled star for a fractional score by clipping
 * a second, filled copy of the row to a percentage width — simpler and sharper
 * than swapping in a half-star glyph, and it keeps the star geometry identical
 * between the filled and empty layers.
 *
 * Presentational only; the score itself comes from the caller.
 */

import { Star } from "@/components/icons"

export default function StarRating({
  rating,
  className = "h-4 w-4",
}: {
  rating: number
  className?: string
}) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100))

  return (
    <span
      className="relative inline-flex shrink-0"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      <span className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={`${className} text-[#dbdbe8]`} />
        ))}
      </span>

      <span
        className="absolute inset-0 flex gap-0.5 overflow-hidden"
        style={{ width: `${pct}%` }}
        aria-hidden="true"
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`${className} shrink-0 fill-[#ff7b00] text-[#ff7b00]`}
          />
        ))}
      </span>
    </span>
  )
}
