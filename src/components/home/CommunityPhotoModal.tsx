"use client"

/**
 * "Tell us your story" — a signed-in customer uploads a pet photo for the
 * homepage's evening-walk photo wall, tagged #KUDLZCare or #KUDLZTales.
 * POST /store/community-photos stores it as pending; it only appears on the
 * wall once the team approves it.
 *
 * Same shell as ProductSuggestionModal: portalled to <body>, focus-trapped,
 * Escape and backdrop close, body scroll locked while open.
 */

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { createPortal } from "react-dom"

import { Camera, CheckCircle, X } from "@/components/icons"
import { fieldClass } from "@/components/FormField"
import Spinner from "@/components/Spinner"
import { useAuth } from "@/context/AuthContext"
import { submitCommunityPhoto, type CommunityHashtag } from "@/lib/api"
import { useFocusTrap } from "@/lib/useFocusTrap"

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ["image/jpeg", "image/png", "image/webp"]
const PET_NAME_MAX = 60
const STORY_MAX = 500
const HASHTAGS: CommunityHashtag[] = ["KUDLZCare", "KUDLZTales"]

const labelClass = "mb-1.5 block text-[11px] font-semibold text-[#52538f]"
const errorClass = "mt-1 text-[12px] text-kudlz-danger"

/** `onSubmitted` runs after a successful upload, so the wall can pin the new photo to its first tile. */
export default function CommunityPhotoModal({
  open,
  onClose,
  onSubmitted,
}: {
  open: boolean
  onClose: () => void
  onSubmitted?: () => void
}) {
  const { user } = useAuth()
  const id = useId()
  const trapRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  useFocusTrap(trapRef, open)

  const [photo, setPhoto] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [hashtag, setHashtag] = useState<CommunityHashtag>("KUDLZTales")
  const [petName, setPetName] = useState("")
  const [story, setStory] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  /* A fresh form each time it opens. */
  useEffect(() => {
    if (!open) return
    setPhoto(null)
    setPhotoError(null)
    setHashtag("KUDLZTales")
    setPetName("")
    setStory("")
    setSubmitError(null)
    setDone(false)
  }, [open])

  useEffect(() => {
    if (!open) return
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

  if (!open || typeof document === "undefined") return null

  const pickPhoto = (next?: File) => {
    if (!next) return
    if (!TYPES.includes(next.type)) { setPhotoError("Please choose a JPEG, PNG or WebP photo."); return }
    if (next.size > MAX_BYTES) { setPhotoError("That photo is over 5 MB. Please choose a smaller one."); return }
    setPhotoError(null)
    setPhoto(next)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return
    if (!photo) { setPhotoError("Please choose a photo of your pet."); return }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await submitCommunityPhoto({
        image: photo,
        hashtag,
        caption: story.trim() || undefined,
        pet_name: petName.trim() || undefined,
      })
      setDone(true)
      onSubmitted?.()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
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
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[460px] overflow-y-auto rounded-kudlz-tile border border-kudlz-border bg-white p-5 text-left shadow-[0_24px_60px_rgba(28,30,108,0.22)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1.5 text-[#9d9ec0] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {done ? (
          <div className="flex flex-col items-center px-2 py-6 text-center" role="status">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-coral-light">
              <CheckCircle className="h-7 w-7 text-kudlz-coral-ink" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="kudlz-heading mt-4 text-[18px]">
              Photo received
            </h2>
            <p className="mt-2 max-w-[340px] text-[14px] leading-5 text-[#52538f]">
              Thanks! Your photo will appear on the wall once our team has had a look.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-[42px] rounded-full bg-kudlz-primary px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kudlz-coral-light">
                <Camera className="h-5 w-5 text-kudlz-coral-ink" aria-hidden="true" />
              </span>
              <div>
                <h2 id={titleId} className="kudlz-heading text-[18px]">
                  Tell us your story
                </h2>
                <p className="mt-0.5 text-[13px] leading-5 text-[#8283ae]">
                  Share your pet&apos;s photo with the KUDLZ community.
                </p>
              </div>
            </div>

            {!user ? (
              <p className="mt-5 rounded-[10px] bg-[#f2f3f8] px-3.5 py-3 text-[13.5px] text-[#52538f]">
                <Link href="/login?next=/" className="font-semibold text-kudlz-primary underline">
                  Sign in to share your pet&apos;s photo
                </Link>
              </p>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <div className="mt-5 grid gap-3.5">
                  <div>
                    <span id={`${id}-photo-label`} className={labelClass}>
                      Your pet&apos;s photo
                    </span>
                    {preview ? (
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt="Preview of your pet's photo" className="h-24 w-24 rounded-[10px] border border-kudlz-border object-cover" />
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => { setPhoto(null); setPhotoError(null) }}
                          className="min-h-[36px] rounded-full border border-[#e3e4ed] bg-white px-4 text-[12.5px] font-semibold text-[#414284] transition-colors hover:bg-[#f2f3f8]"
                        >
                          Remove photo
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        aria-labelledby={`${id}-photo-label ${id}-photo-pick`}
                        aria-describedby={photoError ? `${id}-photo-error` : undefined}
                        onClick={() => photoInput.current?.click()}
                        className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-dashed border-[#c9cadf] px-3 text-[13px] font-medium text-[#52538f] transition-colors hover:bg-[#f2f3f8]"
                      >
                        <span id={`${id}-photo-pick`}>Choose a photo (JPEG, PNG or WebP, up to 5 MB)</span>
                      </button>
                    )}
                    <input
                      ref={photoInput}
                      type="file"
                      hidden
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = "" }}
                    />
                    <p id={`${id}-photo-error`} className={photoError ? errorClass : "sr-only"} aria-live="polite">
                      {photoError}
                    </p>
                  </div>

                  <fieldset>
                    <legend className={labelClass}>Hashtag</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {HASHTAGS.map((tag) => (
                        <label
                          key={tag}
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center rounded-full border text-[13px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-kudlz-primary/40 ${
                            hashtag === tag
                              ? "border-kudlz-primary bg-kudlz-primary text-white"
                              : "border-[#e3e4ed] bg-white text-[#414284] hover:bg-[#f2f3f8]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`${id}-hashtag`}
                            value={tag}
                            checked={hashtag === tag}
                            onChange={() => setHashtag(tag)}
                            disabled={submitting}
                            className="sr-only"
                          />
                          #{tag}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div>
                    <label htmlFor={`${id}-pet`} className={labelClass}>
                      Pet&apos;s name <span className="font-normal text-[#8283ae]">(optional)</span>
                    </label>
                    <input
                      id={`${id}-pet`}
                      value={petName}
                      onChange={(e) => setPetName(e.target.value.slice(0, PET_NAME_MAX))}
                      maxLength={PET_NAME_MAX}
                      className={fieldClass}
                      disabled={submitting}
                      placeholder="e.g. Bruno"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${id}-story`} className={labelClass}>
                      Tell us your story <span className="font-normal text-[#8283ae]">(optional)</span>
                    </label>
                    <textarea
                      id={`${id}-story`}
                      value={story}
                      onChange={(e) => setStory(e.target.value.slice(0, STORY_MAX))}
                      maxLength={STORY_MAX}
                      aria-describedby={`${id}-story-count`}
                      className={`${fieldClass} !h-28 resize-none py-3`}
                      disabled={submitting}
                      placeholder="What makes this moment special?"
                    />
                    <p id={`${id}-story-count`} className="mt-1 text-right text-[12px] text-[#8283ae]">
                      {story.length}/{STORY_MAX}
                    </p>
                  </div>
                </div>

                {submitError && (
                  <p className="mt-4 rounded-[10px] bg-[#f2f3f8] px-3.5 py-2.5 text-[13px] text-kudlz-danger" role="alert">
                    {submitError}
                  </p>
                )}

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[42px] rounded-full border border-[#e3e4ed] bg-white px-5 text-[13.5px] font-semibold text-[#414284] transition-colors hover:bg-[#f2f3f8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-kudlz-coral px-6 text-[13.5px] font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-coral-soft disabled:opacity-70"
                  >
                    {submitting && <Spinner className="h-4 w-4 text-white" label="Submitting" />}
                    {submitting ? "Submitting…" : "Submit"}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
