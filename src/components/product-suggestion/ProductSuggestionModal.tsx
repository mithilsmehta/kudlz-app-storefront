"use client"

/**
 * "Don't see your product?" — the shopper tells us a brand or product we do
 * not carry yet. One form for every place it opens from (header search
 * dropdown, /search, /products); `source` records which.
 *
 * Name, brand and product are required; of email and phone at least one, so
 * we can keep the "we will notify you" promise. The backend
 * (POST /store/product-suggestions) enforces the same rules.
 *
 * Portalled to <body> so it is centered on the viewport and above the sticky
 * header whatever opened it — the header's search dropdown included.
 */

import { useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithRef, type FormEvent } from "react"
import Link from "next/link"
import { createPortal } from "react-dom"

import { CheckCircle, PackageSearch, X } from "@/components/icons"
import { fieldClass } from "@/components/FormField"
import Spinner from "@/components/Spinner"
import { useAuth } from "@/context/AuthContext"
import { submitProductSuggestion, type ProductSuggestionSource } from "@/lib/api"
// Photo limits for a suggestion (the same as the review photos).
const COMMUNITY_MAX_BYTES = 5 * 1024 * 1024
const COMMUNITY_TYPES = ['image/jpeg', 'image/png', 'image/webp']
import { toMobileDigits } from "@/lib/mobileNumber"
import { useFocusTrap } from "@/lib/useFocusTrap"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_RE = /^[6-9]\d{9}$/

const THANK_YOU =
  "Thank you for your suggestion! We will notify you once the product becomes available on our website."

type Fields = {
  name: string
  brand_name: string
  product_name: string
  description: string
  email: string
  phone: string
}

type Errors = Partial<Record<keyof Fields | "contact", string>>

const validate = (f: Fields): Errors => {
  const errors: Errors = {}
  if (!f.name.trim()) errors.name = "Please enter your name."
  if (!f.brand_name.trim()) errors.brand_name = "Please enter the brand name."
  if (!f.product_name.trim()) errors.product_name = "Please enter the product name."

  const email = f.email.trim()
  if (email && !EMAIL_RE.test(email)) errors.email = "Please enter a valid email address."
  if (f.phone && !MOBILE_RE.test(f.phone)) errors.phone = "Please enter a valid 10-digit mobile number."
  if (!email && !f.phone) errors.contact = "Please enter your email address or phone number so we can let you know."
  return errors
}

const labelClass = "mb-1.5 block text-[11px] font-semibold text-[#52538f]"
const errorClass = "mt-1 text-[12px] text-kudlz-danger"

export default function ProductSuggestionModal({
  open,
  onClose,
  source,
  searchTerm = "",
}: {
  open: boolean
  onClose: () => void
  source: ProductSuggestionSource
  /** What the shopper searched for; pre-fills the brand field. */
  searchTerm?: string
}) {
  const { user } = useAuth()
  const id = useId()
  const trapRef = useRef<HTMLDivElement>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)
  useFocusTrap(trapRef, open)

  const [fields, setFields] = useState<Fields>({ name: "", brand_name: "", product_name: "", description: "", email: "", phone: "" })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [sentPhoto, setSentPhoto] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  /* A fresh form each time it opens, pre-filled from the search and the signed-in account. */
  useEffect(() => {
    if (!open) return
    setFields({
      name: [user?.first_name, user?.last_name].filter(Boolean).join(" "),
      brand_name: searchTerm.trim(),
      product_name: "",
      description: "",
      email: user?.email || "",
      phone: user?.phone ? toMobileDigits(user.phone) : "",
    })
    setErrors({})
    setSubmitError(null)
    setDone(false)
    setPhoto(null)
    setPhotoError(null)
    setSentPhoto(false)
    // `user` is read once on open; a sign-in mid-form should not wipe what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, searchTerm])

  useEffect(() => {
    if (!open) return
    firstFieldRef.current?.focus()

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

  const set = (key: keyof Fields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }))
    if (errors[key] || ((key === "email" || key === "phone") && errors.contact)) {
      setErrors((prev) => ({ ...prev, [key]: undefined, ...(key === "email" || key === "phone" ? { contact: undefined } : {}) }))
    }
  }

  const pickPhoto = (next?: File) => {
    if (!next) return
    if (!COMMUNITY_TYPES.includes(next.type)) { setPhotoError("Please choose a JPEG, PNG or WebP photo."); return }
    if (next.size > COMMUNITY_MAX_BYTES) { setPhotoError("That photo is over 5 MB. Please choose a smaller one."); return }
    setPhotoError(null)
    setPhoto(next)
  }

  const signInHref = `/login?next=${encodeURIComponent(
    typeof window !== "undefined" ? window.location.pathname + window.location.search : "/",
  )}`

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = validate(fields)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      await submitProductSuggestion({
        name: fields.name.trim(),
        brand_name: fields.brand_name.trim(),
        product_name: fields.product_name.trim(),
        description: fields.description.trim() || undefined,
        email: fields.email.trim() || undefined,
        phone: fields.phone || undefined,
        search_term: searchTerm.trim() || undefined,
        source,
        image: user ? photo : null,
      })
      setSentPhoto(!!(user && photo))
      setDone(true)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key: keyof Fields, label: string, props: ComponentPropsWithRef<"input"> = {}) => (
    <div>
      <label htmlFor={`${id}-${key}`} className={labelClass}>
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        value={fields[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
        className={fieldClass}
        disabled={submitting}
        {...props}
      />
      {errors[key] && (
        <p id={`${id}-${key}-error`} className={errorClass}>
          {errors[key]}
        </p>
      )}
    </div>
  )

  return createPortal(
    <div
      ref={trapRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-kudlz-primary/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onClick={onClose}
    >
      <div
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[460px] overflow-y-auto rounded-kudlz-tile border border-kudlz-border bg-white p-5 shadow-[0_24px_60px_rgba(28,30,108,0.22)] sm:p-6"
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

        {done ? (
          <div className="flex flex-col items-center px-2 py-6 text-center" role="status">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-coral-light">
              <CheckCircle className="h-7 w-7 text-kudlz-coral-ink" aria-hidden="true" />
            </span>
            <h2 id={`${id}-title`} className="kudlz-heading mt-4 text-[18px]">
              Suggestion received
            </h2>
            <p className="mt-2 max-w-[340px] text-[14px] leading-5 text-[#52538f]">
              {THANK_YOU}
              {sentPhoto ? " We received your photo." : ""}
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
          <form onSubmit={onSubmit} noValidate>
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kudlz-coral-light">
                <PackageSearch className="h-5 w-5 text-kudlz-coral-ink" aria-hidden="true" />
              </span>
              <div>
                <h2 id={`${id}-title`} className="kudlz-heading text-[18px]">
                  Don&apos;t see your product?
                </h2>
                <p className="mt-0.5 text-[13px] leading-5 text-[#8283ae]">
                  Tell us what you&apos;re looking for and we&apos;ll try to bring it to KUDLZ.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3.5">
              {field("name", "Name", { ref: firstFieldRef, autoComplete: "name", maxLength: 120, placeholder: "Your name" })}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {field("brand_name", "Brand Name", { maxLength: 120, placeholder: "e.g. Drools" })}
                {field("product_name", "Product Name", { maxLength: 200, placeholder: "e.g. Adult dog food 3kg" })}
              </div>
              <div>
                <label htmlFor={`${id}-description`} className={labelClass}>
                  Product Description
                </label>
                <textarea
                  id={`${id}-description`}
                  value={fields.description}
                  onChange={(e) => set("description", e.target.value)}
                  className={`${fieldClass} !h-24 resize-none py-3`}
                  disabled={submitting}
                  maxLength={1000}
                  placeholder="Size, flavour, life stage or anything else that helps us find it (optional)"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {field("email", "Email Address", {
                  type: "email",
                  inputMode: "email",
                  autoComplete: "email",
                  maxLength: 254,
                  placeholder: "you@example.com",
                })}
                <div>
                  <label htmlFor={`${id}-phone`} className={labelClass}>
                    Phone Number
                  </label>
                  <span className="relative block">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[13px] font-medium text-[#8283ae]">
                      +91
                    </span>
                    <input
                      id={`${id}-phone`}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="10-digit mobile"
                      value={fields.phone}
                      onChange={(e) => set("phone", toMobileDigits(e.target.value))}
                      aria-invalid={!!errors.phone}
                      aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
                      className={`${fieldClass} pl-11`}
                      disabled={submitting}
                    />
                  </span>
                  {errors.phone && (
                    <p id={`${id}-phone-error`} className={errorClass}>
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <span id={`${id}-photo-label`} className={labelClass}>
                  Photo of the product <span className="font-normal text-[#8283ae]">(optional)</span>
                </span>
                {user ? (
                  <>
                    {preview ? (
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt="Preview of your product photo" className="h-20 w-20 rounded-[10px] border border-kudlz-border object-cover" />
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
                        aria-describedby={`${id}-photo-hint`}
                        onClick={() => photoInput.current?.click()}
                        className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-dashed border-[#c9cadf] px-3 text-[13px] font-medium text-[#52538f] transition-colors hover:bg-[#f2f3f8]"
                      >
                        Choose a photo (JPEG, PNG or WebP, up to 5 MB)
                      </button>
                    )}
                    <input
                      ref={photoInput}
                      type="file"
                      hidden
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = "" }}
                    />
                    <p id={`${id}-photo-hint`} className="mt-1 text-[12px] text-[#8283ae]">
                      A photo of the pack or label helps us find it.
                    </p>
                    <p className={photoError ? errorClass : "sr-only"} aria-live="polite">
                      {photoError}
                    </p>
                  </>
                ) : (
                  <p className="rounded-[10px] bg-[#f2f3f8] px-3.5 py-2.5 text-[13px] text-[#52538f]">
                    <Link href={signInHref} className="font-semibold text-kudlz-primary underline">
                      Sign in to add a photo
                    </Link>
                  </p>
                )}
              </div>

              <p className={errors.contact ? errorClass : "-mt-1 text-[12px] text-[#8283ae]"} role={errors.contact ? "alert" : undefined}>
                {errors.contact || "Email or phone — fill in at least one so we can let you know."}
              </p>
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
                {submitting ? "Submitting…" : "Submit suggestion"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  )
}
