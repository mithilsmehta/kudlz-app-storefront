"use client"

/**
 * "Write a review" — star rating, optional title, the review itself, and
 * photos/videos.
 *
 * Files upload the moment they are picked, one request each, so the shopper
 * sees real progress per file and a failure on one never loses the others.
 * The server hands back a media id per file; submitting the review sends
 * those ids, and the backend attaches them only if they are this customer's
 * own unsubmitted uploads. Removing or replacing a file deletes the upload.
 * Anything picked and then abandoned is swept up by a backend job.
 */

import { useEffect, useId, useRef, useState } from "react"

import {
  deleteReviewMedia,
  submitProductReview,
  uploadReviewMedia,
  type OwnProductReview,
  type UploadedReviewMedia,
} from "@/lib/api"
import {
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  REVIEW_MEDIA,
  REVIEW_MEDIA_ACCEPT,
  REVIEW_MEDIA_HINT,
  REVIEW_TITLE_MAX,
  formatMB,
  reviewMediaKind,
  type ReviewMediaKind,
} from "@/lib/reviews"
import { fieldClass } from "@/components/FormField"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { AlertCircle, Camera, Play, RefreshCw, Star, X } from "@/components/icons"

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"]

type MediaItem = {
  key: string
  file: File
  kind: ReviewMediaKind
  preview: string
  status: "uploading" | "done" | "error"
  progress: number
  media?: UploadedReviewMedia
  error?: string
  abort?: AbortController
}

type FieldErrors = { rating?: string; title?: string; body?: string; media?: string }

let keySeq = 0
const nextKey = () => `m${Date.now().toString(36)}${(keySeq++).toString(36)}`

export default function ReviewForm({
  productId,
  reviewerName,
  onSubmitted,
  onCancel,
}: {
  productId: string
  reviewerName: string
  onSubmitted: (review: OwnProductReview) => void
  onCancel: () => void
}) {
  const uid = useId()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [items, setItems] = useState<MediaItem[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const addInput = useRef<HTMLInputElement>(null)
  const replaceInput = useRef<HTMLInputElement>(null)
  const replacing = useRef<string | null>(null)
  const ratingGroup = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  // Always-current copy for the unmount cleanup below.
  const itemsRef = useRef(items)
  itemsRef.current = items

  useEffect(
    () => () => {
      for (const item of itemsRef.current) {
        item.abort?.abort()
        URL.revokeObjectURL(item.preview)
      }
    },
    [],
  )

  const patch = (key: string, update: Partial<MediaItem>) =>
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...update } : it)))

  const startUpload = (item: MediaItem) => {
    const abort = new AbortController()
    patch(item.key, { abort, status: "uploading", progress: 0, error: undefined })
    uploadReviewMedia(item.file, (p) => patch(item.key, { progress: p }), abort.signal)
      .then((media) => patch(item.key, { status: "done", progress: 1, media, abort: undefined }))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return
        patch(item.key, {
          status: "error",
          abort: undefined,
          error: e instanceof Error ? e.message : "The upload failed.",
        })
      })
  }

  /** Why this file can't be added, given the files that would remain alongside it. */
  const rejectReason = (file: File, others: MediaItem[]): string | null => {
    const kind = reviewMediaKind(file)
    if (!kind) return `"${file.name}" isn't a supported file. ${REVIEW_MEDIA_HINT}.`
    const rules = REVIEW_MEDIA[kind]
    if (file.size > rules.maxBytes) {
      return `"${file.name}" is ${formatMB(file.size)}; ${kind === "image" ? "photos" : "videos"} must be under ${formatMB(rules.maxBytes)}.`
    }
    if (others.filter((o) => o.kind === kind).length >= rules.maxCount) {
      return `You can add up to ${rules.maxCount} ${kind === "image" ? "photos" : "videos"}.`
    }
    return null
  }

  const onAddFiles = (files: FileList | null) => {
    if (!files?.length) return
    let current = items
    const added: MediaItem[] = []
    const problems: string[] = []

    for (const file of Array.from(files)) {
      const reason = rejectReason(file, [...current, ...added])
      if (reason) {
        problems.push(reason)
        continue
      }
      added.push({
        key: nextKey(),
        file,
        kind: reviewMediaKind(file)!,
        preview: URL.createObjectURL(file),
        status: "uploading",
        progress: 0,
      })
    }

    current = [...current, ...added]
    setItems(current)
    setErrors((e) => ({ ...e, media: problems.join(" ") || undefined }))
    added.forEach(startUpload)
  }

  const discardUpload = (item: MediaItem) => {
    item.abort?.abort()
    URL.revokeObjectURL(item.preview)
    // Best effort: if this fails the clean-up job removes the file later.
    if (item.media) deleteReviewMedia(item.media.id).catch(() => {})
  }

  const removeItem = (key: string) => {
    const item = items.find((it) => it.key === key)
    if (!item) return
    discardUpload(item)
    setItems((prev) => prev.filter((it) => it.key !== key))
    setErrors((e) => ({ ...e, media: undefined }))
  }

  const onReplaceFile = (files: FileList | null) => {
    const key = replacing.current
    replacing.current = null
    const file = files?.[0]
    const old = items.find((it) => it.key === key)
    if (!file || !old) return

    const reason = rejectReason(file, items.filter((it) => it.key !== key))
    if (reason) {
      setErrors((e) => ({ ...e, media: reason }))
      return
    }

    discardUpload(old)
    const fresh: MediaItem = {
      key: nextKey(),
      file,
      kind: reviewMediaKind(file)!,
      preview: URL.createObjectURL(file),
      status: "uploading",
      progress: 0,
    }
    setItems((prev) => prev.map((it) => (it.key === key ? fresh : it)))
    setErrors((e) => ({ ...e, media: undefined }))
    startUpload(fresh)
  }

  const validate = (): FieldErrors => {
    const next: FieldErrors = {}
    const text = body.trim()
    if (!rating) next.rating = "Choose a star rating."
    if (title.trim().length > REVIEW_TITLE_MAX) next.title = `Keep the title to ${REVIEW_TITLE_MAX} characters.`
    if (text.length < REVIEW_BODY_MIN) next.body = `Tell us a little more: at least ${REVIEW_BODY_MIN} characters.`
    else if (text.length > REVIEW_BODY_MAX) next.body = `Keep your review to ${REVIEW_BODY_MAX} characters.`
    if (items.some((it) => it.status === "uploading")) next.media = "Wait for your uploads to finish."
    else if (items.some((it) => it.status === "error")) next.media = "Remove or retry the files that didn't upload."
    return next
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const found = validate()
    setErrors(found)
    if (found.rating) {
      ratingGroup.current?.querySelector<HTMLInputElement>("input")?.focus()
      return
    }
    if (found.body) {
      bodyRef.current?.focus()
      return
    }
    if (Object.values(found).some(Boolean)) return

    setSubmitting(true)
    try {
      const review = await submitProductReview(productId, {
        rating,
        title: title.trim() || null,
        body: body.trim(),
        media_ids: items.map((it) => it.media!.id),
      })
      // The uploads now belong to the review; only release the local previews.
      items.forEach((it) => URL.revokeObjectURL(it.preview))
      itemsRef.current = []
      setItems([])
      onSubmitted(review)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Your review could not be submitted. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const shown = hover || rating
  const bodyLength = body.trim().length
  const imageCount = items.filter((it) => it.kind === "image").length
  const videoCount = items.filter((it) => it.kind === "video").length
  const canAddMore = imageCount < REVIEW_MEDIA.image.maxCount || videoCount < REVIEW_MEDIA.video.maxCount

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby={`${uid}-heading`}
      className="rounded-[13px] border border-[#e3e3ed] bg-white px-4 py-5 md:px-6 md:py-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${uid}-heading`} className="font-display text-[16px] font-bold text-kudlz-primary md:text-[16px]">
          Write a review
        </h3>
        <p className="text-[12.5px] text-[#8283ae]">
          Posting as <span className="font-semibold text-[#414284]">{reviewerName}</span>
        </p>
      </div>

      {/* RATING — native radios, so arrow keys and screen readers work as a group. */}
      <fieldset className="mt-5">
        <legend className="mb-2 block text-[12px] font-semibold text-[#52538f]">
          Your rating <span className="text-[#b55b55]" aria-hidden="true">*</span>
        </legend>
        <div className="flex items-center gap-3">
          <div
            ref={ratingGroup}
            className="flex gap-1"
            onMouseLeave={() => setHover(0)}
            aria-describedby={errors.rating ? `${uid}-rating-error` : undefined}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
                <input
                  type="radio"
                  name={`${uid}-rating`}
                  value={n}
                  checked={rating === n}
                  onChange={() => {
                    setRating(n)
                    setErrors((e) => ({ ...e, rating: undefined }))
                  }}
                  className="peer sr-only"
                  aria-label={`${n} star${n > 1 ? "s" : ""}: ${RATING_LABELS[n]}`}
                />
                <span className="block rounded-md p-0.5 peer-focus-visible:ring-2 peer-focus-visible:ring-kudlz-coral">
                  <Star
                    className={`h-7 w-7 transition-colors ${
                      n <= shown ? "fill-[#ff7b00] text-[#ff7b00]" : "text-[#cfcfe0]"
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </label>
            ))}
          </div>
          <span className="min-w-[70px] text-[13px] font-semibold text-[#414284]" aria-hidden="true">
            {RATING_LABELS[shown]}
          </span>
        </div>
        {errors.rating && <FieldError id={`${uid}-rating-error`}>{errors.rating}</FieldError>}
      </fieldset>

      {/* TITLE */}
      <div className="mt-5">
        <label htmlFor={`${uid}-title`} className="mb-1.5 block text-[12px] font-semibold text-[#52538f]">
          Review title <span className="font-normal text-[#898ab3]">(optional)</span>
        </label>
        <input
          id={`${uid}-title`}
          type="text"
          value={title}
          maxLength={REVIEW_TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sum it up in a few words"
          className={fieldClass}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${uid}-title-error` : undefined}
        />
        {errors.title && <FieldError id={`${uid}-title-error`}>{errors.title}</FieldError>}
      </div>

      {/* BODY */}
      <div className="mt-5">
        <label htmlFor={`${uid}-body`} className="mb-1.5 block text-[12px] font-semibold text-[#52538f]">
          Your review <span className="text-[#b55b55]" aria-hidden="true">*</span>
        </label>
        <textarea
          id={`${uid}-body`}
          ref={bodyRef}
          value={body}
          rows={5}
          maxLength={REVIEW_BODY_MAX}
          required
          onChange={(e) => {
            setBody(e.target.value)
            if (errors.body) setErrors((x) => ({ ...x, body: undefined }))
          }}
          placeholder="How did your pet take to it? What did you like, and what could be better?"
          className={`${fieldClass} h-auto resize-y py-3 leading-[1.6]`}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${uid}-body-count${errors.body ? ` ${uid}-body-error` : ""}`}
        />
        <div className="mt-1 flex items-start justify-between gap-3">
          {errors.body ? <FieldError id={`${uid}-body-error`}>{errors.body}</FieldError> : <span />}
          <p id={`${uid}-body-count`} className="shrink-0 pt-1 text-[11.5px] text-[#898ab3]">
            {bodyLength}/{REVIEW_BODY_MAX}
          </p>
        </div>
      </div>

      {/* MEDIA */}
      <div className="mt-4">
        <p className="mb-1.5 block text-[12px] font-semibold text-[#52538f]">
          Photos & videos <span className="font-normal text-[#898ab3]">(optional)</span>
        </p>

        <ul className="flex flex-wrap gap-2.5" aria-label="Your uploads">
          {items.map((item) => (
            <MediaPreview
              key={item.key}
              item={item}
              onRemove={() => removeItem(item.key)}
              onReplace={() => {
                replacing.current = item.key
                replaceInput.current?.click()
              }}
              onRetry={() => startUpload(item)}
            />
          ))}

          {canAddMore && (
            <li>
              <button
                type="button"
                onClick={() => addInput.current?.click()}
                className="
                  flex
                  h-[88px]
                  w-[88px]
                  flex-col
                  items-center
                  justify-center
                  gap-1.5

                  rounded-[10px]

                  border
                  border-dashed
                  border-[#c4c4d9]

                  bg-[#f2f3f8]

                  text-[11.5px]
                  font-semibold
                  text-[#595a94]

                  transition-colors

                  hover:border-kudlz-coral
                  hover:text-kudlz-coral-ink

                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-kudlz-coral
                "
                aria-describedby={`${uid}-media-hint`}
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                Add files
              </button>
            </li>
          )}
        </ul>

        <p id={`${uid}-media-hint`} className="mt-2 text-[11.5px] leading-[1.5] text-[#898ab3]">
          Up to {REVIEW_MEDIA.image.maxCount} photos and {REVIEW_MEDIA.video.maxCount} videos. {REVIEW_MEDIA_HINT}.
        </p>
        {errors.media && <FieldError>{errors.media}</FieldError>}

        <input
          ref={addInput}
          type="file"
          accept={REVIEW_MEDIA_ACCEPT}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onAddFiles(e.target.files)
            e.target.value = ""
          }}
        />
        <input
          ref={replaceInput}
          type="file"
          accept={REVIEW_MEDIA_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onReplaceFile(e.target.files)
            e.target.value = ""
          }}
        />
      </div>

      <ErrorBanner message={submitError} />

      <p className="mt-4 text-[11.5px] leading-[1.6] text-[#898ab3]">
        Some reviews are checked by our team before they appear. Please keep it about the product — no links or personal details.
      </p>

      <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="h-[46px] rounded-[11px] border border-[#e3e4ed] bg-white px-5 text-[13.5px] font-bold text-[#2f3179] transition-colors hover:border-[#bbbbd3] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="flex h-[46px] items-center justify-center gap-2 rounded-[11px] bg-kudlz-coral px-6 text-[13.5px] font-bold text-kudlz-primary shadow-[0_5px_14px_rgba(255,123,0,0.24)] transition-all hover:bg-[#ff7b00] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Spinner className="h-4 w-4 text-white" label="Submitting review" />
              Submitting…
            </>
          ) : (
            "Submit review"
          )}
        </button>
      </div>
    </form>
  )
}

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[12px] font-medium text-[#9d4f49]">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

function MediaPreview({
  item,
  onRemove,
  onReplace,
  onRetry,
}: {
  item: MediaItem
  onRemove: () => void
  onReplace: () => void
  onRetry: () => void
}) {
  const label = `${item.kind === "image" ? "Photo" : "Video"} ${item.file.name}`

  return (
    <li className="w-[88px]">
      <div
        className={`relative h-[88px] w-[88px] overflow-hidden rounded-[10px] border bg-[#f2f3f8] ${
          item.status === "error" ? "border-[#bfc0d6]" : "border-[#e3e3ed]"
        }`}
      >
        {item.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.preview} alt={label} className="h-full w-full object-cover" />
        ) : (
          <>
            <video src={item.preview} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-label={label} />
            <span className="pointer-events-none absolute bottom-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-kudlz-primary/55">
              <Play className="ml-px h-3 w-3 fill-white text-white" aria-hidden="true" />
            </span>
          </>
        )}

        {item.status === "uploading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/70">
            <Spinner className="h-4 w-4 text-kudlz-coral-ink" label={`Uploading ${item.file.name}`} />
            <span className="text-[11px] font-bold text-[#414284]">{Math.round(item.progress * 100)}%</span>
          </div>
        )}

        {item.status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80">
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-bold text-[#9d4f49] shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral"
              aria-label={`Retry uploading ${item.file.name}`}
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onRemove}
          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-kudlz-primary/60 text-white hover:bg-kudlz-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral"
          aria-label={`Remove ${item.file.name}`}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {item.status === "error" ? (
        <p className="mt-1 line-clamp-3 text-[10.5px] leading-[1.35] text-[#9d4f49]" role="alert">
          {item.error}
        </p>
      ) : (
        <button
          type="button"
          onClick={onReplace}
          disabled={item.status === "uploading"}
          className="mt-1 w-full text-center text-[11.5px] font-semibold text-[#595a94] underline-offset-2 hover:text-kudlz-coral-ink hover:underline disabled:opacity-50"
          aria-label={`Replace ${item.file.name}`}
        >
          Replace
        </button>
      )}
    </li>
  )
}
