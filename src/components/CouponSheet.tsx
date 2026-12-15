"use client"

import { useEffect, useRef, useState } from "react"

import { Coupon } from "@/lib/api"

import { formatCurrency } from "@/lib/currency"

import { Tag, Check, X, AlertCircle } from "@/components/icons"

import Spinner from "@/components/Spinner"
import { useFocusTrap } from "@/lib/useFocusTrap"

export default function CouponSheet({
  open,
  coupons,
  isLoading,
  currencyCode,
  busyCode,
  onApply,
  onRemove,
  onClose,
}: {
  open: boolean
  coupons: Coupon[]
  isLoading: boolean
  currencyCode?: string
  busyCode: string | null
  onApply: (code: string) => Promise<void>
  onRemove: (code: string) => Promise<void>
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, open)

  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    setError(null)

    closeRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", onKey)

    const previous = document.body.style.overflow

    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener("keydown", onKey)

      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  const handle = async (fn: () => Promise<void>) => {
    setError(null)

    try {
      await fn()
    } catch (e: any) {
      setError(e?.message || "Could not update the coupon.")
    }
  }

  return (
    <div ref={trapRef}
      className="
        fixed
        inset-0
        z-50

        flex
        items-end
        justify-center

        bg-[#090b60]/45

        backdrop-blur-[2px]

        sm:items-center
        sm:p-6
      "
      role="dialog"
      aria-modal="true"
      aria-labelledby="coupon-sheet-title"
      onClick={onClose}
    >
      <div
        className="
          flex
          max-h-[88vh]
          w-full
          max-w-lg
          flex-col

          overflow-hidden

          rounded-t-[22px]

          border
          border-[#e0e0eb]

          bg-kudlz-bg

          shadow-[0_20px_60px_rgba(13,15,98,0.20)]

          sm:rounded-[20px]
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}

        <div
          className="
            flex
            items-center
            justify-between

            border-b
            border-[#f2f3f8]

            bg-white

            px-5
            py-4
          "
        >
          <div>
            <p
              className="
                text-[9px]
                font-bold
                uppercase
                tracking-[0.12em]

                text-[#7d7eab]
              "
            >
              Offers
            </p>

            <h2
              id="coupon-sheet-title"
              className="
                mt-0.5

                font-display
                text-[20px]
                font-semibold

                text-kudlz-primary
              "
            >
              Available Coupons
            </h2>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="
              flex
              h-8
              w-8
              items-center
              justify-center

              rounded-full

              bg-[#f2f3f8]

              text-[#68699d]

              transition-colors

              hover:bg-kudlz-surface
              hover:text-kudlz-primary
            "
          >
            <X
              className="
                h-4
                w-4
              "
              aria-hidden="true"
            />
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div
            role="alert"
            className="
              mx-5
              mt-4

              flex
              items-start
              gap-2

              rounded-[10px]

              border
              border-[#d9dae7]

              bg-[#f2f3f8]

              px-3.5
              py-3
            "
          >
            <AlertCircle
              className="
                mt-px
                h-4
                w-4
                shrink-0

                text-[#b55b55]
              "
              aria-hidden="true"
            />

            <p
              className="
                text-[12px]
                font-medium

                text-[#9d4f49]
              "
            >
              {error}
            </p>
          </div>
        )}

        {/* CONTENT */}

        <div
          className="
            flex-1

            overflow-y-auto

            px-5
            py-4
          "
        >
          {isLoading ? (
            <div
              className="
                flex
                justify-center

                py-12
              "
            >
              <Spinner
                className="
                  h-6
                  w-6

                  text-kudlz-primary
                "
                label="Loading coupons"
              />
            </div>
          ) : coupons.length === 0 ? (
            <div
              className="
                flex
                flex-col
                items-center

                py-12

                text-center
              "
            >
              <div
                className="
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center

                  rounded-full

                  bg-kudlz-surface
                "
              >
                <Tag
                  className="
                    h-6
                    w-6

                    text-[#7475a5]
                  "
                  aria-hidden="true"
                />
              </div>

              <p
                className="
                  mt-4

                  font-display
                  text-[18px]
                  font-semibold

                  text-kudlz-primary
                "
              >
                No coupons available
              </p>

              <p
                className="
                  mt-1

                  text-[11px]

                  text-[#7576a6]
                "
              >
                Check back later for offers.
              </p>
            </div>
          ) : (
            <ul
              className="
                space-y-3
              "
            >
              {coupons.map((c) => {
                const busy = busyCode === c.code

                return (
                  <li
                    key={c.code}
                    className={`
                      rounded-[14px]

                      border

                      p-4

                      transition-colors

                      ${
                        c.applied
                          ? "border-[#b3b4ce] bg-[#f2f3f8]"
                          : c.eligible
                            ? "border-[#dbdbe8] bg-white"
                            : "border-dashed border-[#e3e4ed] bg-[#f2f3f8]"
                      }
                    `}
                  >
                    <div
                      className="
                        flex
                        items-start
                        justify-between
                        gap-3
                      "
                    >
                      <div
                        className="
                          min-w-0
                          flex-1
                        "
                      >
                        <span
                          className="
                            inline-flex
                            items-center
                            gap-1.5

                            rounded-[7px]

                            border
                            border-dashed
                            border-[#7778a7]

                            bg-kudlz-surface

                            px-2.5
                            py-1
                          "
                        >
                          <Tag
                            className="
                              h-3
                              w-3

                              text-[#4e508d]
                            "
                            aria-hidden="true"
                          />

                          <span
                            className="
                              text-[10px]
                              font-bold
                              tracking-[0.08em]

                              text-[#3b3d80]
                            "
                          >
                            {c.code}
                          </span>
                        </span>

                        <p
                          className="
                            mt-2.5

                            text-[13px]
                            font-bold

                            text-[#101264]
                          "
                        >
                          {c.title}
                        </p>

                        <p
                          className="
                            mt-1

                            text-[11px]
                            leading-5

                            text-[#7071a2]
                          "
                        >
                          {c.description}
                        </p>

                        {!c.eligible && c.shortfall > 0 && (
                          <p
                            className="
                                mt-2

                                text-[10px]
                                font-semibold

                                text-[#7475a5]
                              "
                          >
                            Add {formatCurrency(c.shortfall, currencyCode)} more
                            to use this
                          </p>
                        )}

                        {!c.eligible && c.item_shortfall > 0 && (
                          <p
                            className="
                                mt-2

                                text-[10px]
                                font-semibold

                                text-[#7475a5]
                              "
                          >
                            Add {c.item_shortfall} more{" "}
                            {c.item_shortfall === 1 ? "item" : "items"} to use
                            this
                          </p>
                        )}
                      </div>

                      <div
                        className="
                          shrink-0
                          pt-1
                        "
                      >
                        {c.applied ? (
                          <button
                            type="button"
                            onClick={() => handle(() => onRemove(c.code))}
                            disabled={busy}
                            className="
                              flex
                              h-8
                              items-center
                              gap-1

                              rounded-[8px]

                              border
                              border-[#8384af]

                              px-3

                              text-[10px]
                              font-bold

                              text-[#4f508d]

                              disabled:opacity-60
                            "
                          >
                            {busy ? (
                              <Spinner
                                className="
                                  h-3.5
                                  w-3.5

                                  text-[#4f508d]
                                "
                              />
                            ) : (
                              <>
                                <Check
                                  className="
                                    h-3
                                    w-3
                                  "
                                  aria-hidden="true"
                                />
                                APPLIED
                              </>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handle(async () => {
                                await onApply(c.code)
                                onClose()
                              })
                            }
                            disabled={busy || !c.eligible}
                            className="
                              flex
                              h-8
                              min-w-[65px]
                              items-center
                              justify-center

                              rounded-[8px]

                              bg-kudlz-primary

                              px-3

                              text-[10px]
                              font-bold

                              text-white

                              transition-colors

                              hover:bg-kudlz-dark

                              disabled:cursor-not-allowed
                              disabled:opacity-35
                            "
                          >
                            {busy ? (
                              <Spinner
                                className="
                                  h-3.5
                                  w-3.5

                                  text-white
                                "
                              />
                            ) : (
                              "APPLY"
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* FOOTER */}

        <p
          className="
            border-t
            border-[#f2f3f8]

            bg-white

            px-5
            py-3

            text-[9px]
            leading-4

            text-[#8788b1]
          "
        >
          Only one coupon can be applied per order. Choosing another replaces
          the current one.
        </p>
      </div>
    </div>
  )
}
