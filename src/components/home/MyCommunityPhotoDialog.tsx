"use client"

/**
 * Opened by tapping the shopper's own photo (tile 1 of the evening-walk wall):
 * the photo with two choices, Remove and Close. Remove takes it off the wall
 * (DELETE /store/community-photos/:id), pending or approved.
 *
 * Same shell as CommunityPhotoModal: portalled to <body>, focus-trapped,
 * Escape and backdrop close, body scroll locked while open.
 */

import { useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { X } from "@/components/icons"
import Spinner from "@/components/Spinner"
import { deleteMyCommunityPhoto, type MyCommunityPhoto } from "@/lib/api"
import { useFocusTrap } from "@/lib/useFocusTrap"

export default function MyCommunityPhotoDialog({
  photo,
  onClose,
  onRemoved,
}: {
  photo: MyCommunityPhoto | null
  onClose: () => void
  onRemoved: () => void
}) {
  const open = Boolean(photo)
  const id = useId()
  const trapRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useFocusTrap(trapRef, open)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setRemoving(false)
    setError(null)
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!photo || typeof document === "undefined") return null

  const remove = async () => {
    if (removing) return
    setRemoving(true)
    setError(null)
    try {
      await deleteMyCommunityPhoto(photo.id)
      onRemoved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
      setRemoving(false)
    }
  }

  const titleId = `${id}-title`
  return createPortal(
    <div
      ref={trapRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-kudlz-primary/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[380px] rounded-kudlz-tile border border-kudlz-border bg-white p-5 text-left shadow-[0_24px_60px_rgba(28,30,108,0.22)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1.5 text-[#9d9ec0] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 id={titleId} className="kudlz-heading pr-8 text-[18px]">
          Your photo
        </h2>
        <p className="mt-0.5 text-[13px] leading-5 text-[#8283ae]">
          {photo.status === "pending" ? "Waiting for review" : "On the KUDLZ community wall"}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.image_url}
          alt={photo.pet_name ? `${photo.pet_name}, your uploaded photo` : "Your uploaded pet photo"}
          className="mt-4 aspect-square w-full rounded-[12px] border border-kudlz-border object-cover"
        />
        {error ? (
          <p className="mt-3 text-[12.5px] text-kudlz-danger" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={remove}
            disabled={removing}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-kudlz-danger px-5 text-[14px] font-semibold text-kudlz-danger transition-colors hover:bg-[#fff1ef] disabled:opacity-70"
          >
            {removing ? <Spinner className="h-4 w-4" label="Removing" /> : null}
            Remove
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full bg-kudlz-primary px-5 text-[14px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
