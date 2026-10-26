"use client"

/**
 * ============================================================
 * KUDLZ — COUPON CODES
 * ============================================================
 *
 * The codes come from Medusa's promotions via `getCoupons()` — the same source
 * the cart's CouponSheet reads — rather than being typed into this file.
 *
 * That matters more than it looks. A hardcoded "SAVE15" on a marketing page is
 * a promise the checkout has no idea about: the moment the promotion is edited
 * or expires in Medusa Admin, the page keeps advertising a code that now fails
 * at the till. Reading the live list means this page can only ever show codes
 * that actually work.
 *
 * The consequence is that this section renders nothing when no promotions
 * exist. That is the correct behaviour — an empty coupon strip is better than
 * a fictional one.
 */

import { useEffect, useState } from "react"

import { Coupon, getCoupons } from "@/lib/api"
import { Check, Tag, Truck } from "@/components/icons"

type CouponCodesProps = {
  /** Chrome above the coupon grid — CMS-editable via the Offers Page's couponSection* fields. */
  title?: string
  subtitle?: string
  description?: string
}

export default function CouponCodes({
  title = "Coupon codes",
  subtitle = "Codes you can use at checkout",
  description = "These are live promotions from the store: copy one and enter it at checkout. If a code isn't here, it isn't running.",
}: CouponCodesProps = {}) {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    /*
     * No cart id is passed: this page is browsed before there is a cart, so
     * per-cart eligibility ("add ₹201 more") cannot be computed and the
     * minimum is shown as a plain condition instead.
     */
    getCoupons()
      .then((data) => {
        if (!cancelled) setCoupons(data)
      })
      .catch(() => {
        if (!cancelled) setCoupons([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      // Clipboard access is denied in some browsers and over plain HTTP. The
      // code is displayed in full and selectable, so a failed copy is a minor
      // inconvenience rather than a dead end — no error worth showing.
    }
  }

  if (!coupons || coupons.length === 0) return null

  return (
    <section className="kudlz-container pb-6 pt-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7d7eab]">
        {title}
      </p>

      <h2 className="mt-1 font-display text-[26px] font-semibold text-kudlz-primary md:text-[30px]">
        {subtitle}
      </h2>

      <p className="mt-2 max-w-2xl text-[12px] leading-5 text-[#6b6da0]">
        {description}
      </p>

      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((coupon) => {
          const isDelivery = coupon.target_type === "shipping_methods"
          const Icon = isDelivery ? Truck : Tag
          const isCopied = copied === coupon.code

          return (
            <li
              key={coupon.code}
              className="flex flex-col rounded-[18px] border border-dashed border-[#cecedf] bg-[#f2f3f8] p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-kudlz-primary text-white">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-[16px] font-semibold text-kudlz-primary">
                    {coupon.title}
                  </p>

                  <p className="mt-1 text-[12px] leading-5 text-[#5f6097]">
                    {coupon.description}
                  </p>
                </div>
              </div>

              {coupon.min_subtotal > 0 && (
                <p className="mt-3 text-[11px] text-[#7e7fab]">
                  On orders above ₹{coupon.min_subtotal.toLocaleString("en-IN")}
                </p>
              )}

              {coupon.min_items > 0 && (
                <p className="mt-1 text-[11px] text-[#7e7fab]">
                  Requires {coupon.min_items} items in the cart
                </p>
              )}

              <div className="mt-4 flex items-center gap-2 border-t border-dashed border-[#d8d8e6] pt-4">
                <code className="flex-1 select-all rounded-[10px] border border-[#dbdbe8] bg-white px-3 py-2 text-[13px] font-bold tracking-[0.08em] text-kudlz-primary">
                  {coupon.code}
                </code>

                <button
                  type="button"
                  onClick={() => copy(coupon.code)}
                  className="shrink-0 rounded-full bg-kudlz-primary px-4 py-2 text-[11.5px] font-semibold text-white transition-colors hover:bg-kudlz-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
                >
                  {isCopied ? (
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </span>
                  ) : (
                    "Copy"
                  )}
                </button>
              </div>

              {/* Announced to screen readers, which do not see the label swap. */}
              <span aria-live="polite" className="sr-only">
                {isCopied ? `${coupon.code} copied to clipboard` : ""}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
