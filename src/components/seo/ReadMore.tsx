"use client"

import { useState, type ReactNode } from "react"

/**
 * Collapses long SEO copy behind a "Read more" toggle without ever removing
 * it from the DOM — a CSS max-height clamp, not conditional rendering, so
 * the full text is present in the server-rendered HTML (and to crawlers)
 * whether or not a visitor ever expands it.
 */
export default function ReadMore({
  children,
  collapsedHeight = 220,
}: {
  children: ReactNode
  collapsedHeight?: number
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div>
      <div
        className="relative overflow-hidden transition-[max-height] duration-300 ease-out"
        // "none" when open: a fixed cap cut off the end of long guides.
        style={{ maxHeight: expanded ? "none" : collapsedHeight }}
      >
        {children}
        {!expanded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-kudlz-bg to-transparent"
          />
        )}
      </div>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="mt-3 text-[13px] font-semibold text-kudlz-primary hover:underline"
      >
        {expanded ? "Show less" : "Read more"}
      </button>
    </div>
  )
}
