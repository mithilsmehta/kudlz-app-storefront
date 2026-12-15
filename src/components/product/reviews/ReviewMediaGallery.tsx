"use client"

/**
 * A review's photos and videos: a row of square thumbnails that open a
 * full-size viewer.
 *
 * Plain <img>/<video> rather than next/image: review media is served from
 * wherever the File Module stored it (the backend's /static locally, a bucket
 * or CDN in production), and next/image refuses any host not listed in
 * next.config.js — a customer photo must not break on a config detail.
 *
 * Thumbnails still ask the optimizer for a small copy (originals can be
 * 1.5 MB PNGs) and fall back to the original if it refuses the host.
 */
const thumbUrl = (url: string) => `/_next/image?url=${encodeURIComponent(url)}&w=256&q=75`

import { useCallback, useEffect, useRef, useState } from "react"

import type { ProductReviewMedia } from "@/lib/api"
import { ChevronLeft, ChevronRight, Play, X } from "@/components/icons"
import { useFocusTrap } from "@/lib/useFocusTrap"

export default function ReviewMediaGallery({
  media,
  reviewerName,
}: {
  media: ProductReviewMedia[]
  reviewerName: string
}) {
  const [open, setOpen] = useState<number | null>(null)

  if (!media.length) return null

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Photos and videos from this review">
        {media.map((item, i) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="
                relative
                block
                h-[72px]
                w-[72px]
                overflow-hidden

                rounded-[10px]

                border
                border-[#e3e3ed]

                bg-[#f2f3f8]

                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-kudlz-coral
                focus-visible:ring-offset-2

                md:h-20
                md:w-20
              "
              aria-label={`Open ${item.type === "video" ? "video" : "photo"} ${i + 1} of ${media.length} from ${reviewerName}`}
            >
              {item.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbUrl(item.url)}
                  onError={(e) => {
                    // once only, so a broken original can't loop
                    if (e.currentTarget.dataset.fallback) return
                    e.currentTarget.dataset.fallback = "1"
                    e.currentTarget.src = item.url
                  }}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <video
                    src={`${item.url}#t=0.1`}
                    preload="metadata"
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-kudlz-primary/25">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90">
                      <Play className="ml-0.5 h-4 w-4 fill-kudlz-primary text-kudlz-primary" aria-hidden="true" />
                    </span>
                  </span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <MediaViewer media={media} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} reviewerName={reviewerName} />
      )}
    </>
  )
}

function MediaViewer({
  media,
  index,
  onIndexChange,
  onClose,
  reviewerName,
}: {
  media: ProductReviewMedia[]
  index: number
  onIndexChange: (i: number) => void
  onClose: () => void
  reviewerName: string
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, true)
  const returnFocus = useRef<Element | null>(null)
  const item = media[index]
  const many = media.length > 1

  const go = useCallback(
    (delta: number) => onIndexChange((index + delta + media.length) % media.length),
    [index, media.length, onIndexChange],
  )

  useEffect(() => {
    returnFocus.current = document.activeElement
    closeRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = overflow
      ;(returnFocus.current as HTMLElement | null)?.focus?.()
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      else if (many && e.key === "ArrowRight") go(1)
      else if (many && e.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go, many, onClose])

  return (
    <div ref={trapRef}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-kudlz-primary/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.type === "video" ? "Video" : "Photo"} ${index + 1} of ${media.length} from ${reviewerName}`}
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label="Close"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="flex max-h-full max-w-4xl items-center justify-center" onClick={(e) => e.stopPropagation()}>
        {item.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.url} alt={`Photo from ${reviewerName}'s review`} className="max-h-[82vh] max-w-full rounded-[10px] object-contain" />
        ) : (
          <video
            key={item.id}
            src={item.url}
            controls
            autoPlay
            playsInline
            className="max-h-[82vh] max-w-full rounded-[10px] bg-black"
          >
            Your browser can&apos;t play this video.
          </video>
        )}
      </div>

      {many && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              go(-1)
            }}
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Previous"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              go(1)
            }}
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Next"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[13px] text-white/80" aria-live="polite">
            {index + 1} / {media.length}
          </p>
        </>
      )}
    </div>
  )
}
