"use client"

/**
 * Page turning for the Wellness Book: a page swings on its spine (left edge)
 * and the arrows underneath step through. Used by the dose record and by the
 * add-vaccines form, so both turn the same way.
 */

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useState, type ReactNode } from "react"

import { ChevronLeft, ChevronRight } from "@/components/icons"

/* Forward: the page swings away and the next is revealed under it. Back: the previous page swings in. */
const PAGE_TURN = {
  enter: (dir: number) => (dir > 0 ? { opacity: 0, rotateY: 0 } : { opacity: 1, rotateY: -90 }),
  center: { opacity: 1, rotateY: 0 },
  exit: (dir: number) => (dir > 0 ? { opacity: 1, rotateY: -90 } : { opacity: 0, rotateY: 0 }),
}

const PAGE_BUTTON =
  "grid h-9 w-9 place-items-center rounded-full border border-[#dddee9] bg-white text-kudlz-primary transition-colors hover:bg-[#f2f3f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary disabled:cursor-default disabled:opacity-35 disabled:hover:bg-white"

/** Page state for `count` items, `perPage` at a time; clamped when items are removed. */
export function useBookPages(count: number, perPage: number | undefined) {
  const [page, setPage] = useState(0)
  const [turn, setTurn] = useState(1)
  const pageCount = perPage ? Math.max(1, Math.ceil(count / perPage)) : 1
  const current = Math.min(page, pageCount - 1)
  const turnTo = (next: number) => {
    setTurn(next >= current ? 1 : -1)
    setPage(next)
  }
  const slice = <T,>(items: T[]) => (perPage ? items.slice(current * perPage, (current + 1) * perPage) : items)
  return { current, pageCount, turn, turnTo, slice }
}

export function BookPage({
  pages,
  className,
  children,
}: {
  pages: ReturnType<typeof useBookPages>
  className?: string
  children: ReactNode
}) {
  const reduceMotion = useReducedMotion()
  const { current, pageCount, turn, turnTo } = pages
  return (
    <div className="[perspective:1400px]">
      <AnimatePresence mode="wait" custom={turn} initial={false}>
        <motion.div
          key={current}
          custom={turn}
          variants={PAGE_TURN}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduceMotion ? 0 : 0.32, ease: "easeInOut" }}
          style={{ transformOrigin: "left center" }}
          className={className}
        >
          {children}
        </motion.div>
      </AnimatePresence>

      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => turnTo(current - 1)} disabled={current === 0} aria-label="Previous page" className={PAGE_BUTTON}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span aria-live="polite" className="text-[13.5px] italic text-[#7e7fab]">
            Page {current + 1} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => turnTo(current + 1)}
            disabled={current === pageCount - 1}
            aria-label="Next page"
            className={PAGE_BUTTON}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
