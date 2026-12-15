"use client"

import { usePageCopy } from "@/lib/useSiteContent"
import { useEffect, useRef, useState } from "react"

import { ChevronRight } from "@/components/icons"

/**
 * The "About this product" prose. Starts collapsed to a few lines with a fade
 * and a "Read the full description" toggle, because catalogue copy can run to
 * a full screen of text. Copy short enough to fit shows no toggle.
 */
export default function ExpandableDescription({
  paragraphs,
}: {
  paragraphs: string[]
}) {
  const t = usePageCopy("shop")
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = boxRef.current
    if (el) setOverflows(el.scrollHeight > el.clientHeight + 1)
  }, [paragraphs])

  return (
    <div>
      <div
        ref={boxRef}
        className={`relative space-y-3 overflow-hidden ${expanded ? "" : "max-h-[200px]"}`}
      >
        {paragraphs.map((paragraph, i) => (
          <p key={i} className="max-w-[860px] text-[15px] leading-[1.7] text-kudlz-primary/80">
            {paragraph}
          </p>
        ))}
        {overflows && !expanded && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white" />
        )}
      </div>

      {overflows && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-3 inline-flex items-center gap-1 text-[14px] font-bold text-kudlz-coral hover:underline"
        >
          {expanded ? t("shop.product.show-less", "Show less") : t("shop.product.read-full", "Read the full description")}
          <ChevronRight className={`h-4 w-4 transition-transform ${expanded ? "-rotate-90" : ""}`} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
