"use client"

/**
 * The "check delivery" row in the buy box.
 *
 * Distinct from ProductDeliveryEta, which only *displays* an ETA for a pincode
 * the header widget already resolved and renders nothing otherwise. This one
 * asks, so a visitor who never touched the header widget can still find out
 * whether we deliver to them without leaving the product.
 *
 * A serviceable lookup writes through to the same localStorage key the header
 * widget uses (setStoredDeliveryLocation), so checking here updates the header
 * and the rest of the session rather than creating a second, disagreeing idea
 * of where the customer is.
 *
 * The ETA is geography-only, exactly as everywhere else it is shown — see the
 * comment on the backend's serviceability route.
 *
 * The redesign lays this out as one inline row — short pincode field, outlined
 * "Check delivery", answer alongside — instead of a full-width field with a
 * filled button and the answer on a line of its own below it.
 */

import { useEffect, useState } from "react"

import {
  getServiceability,
  getStoredDeliveryLocation,
  setStoredDeliveryLocation,
  type ServiceabilityResult,
} from "@/lib/api"
import { Truck } from "@/components/icons"
import Spinner from "@/components/Spinner"

/**
 * "Wed, 16 Sep" for an ETA of N days out.
 *
 * Derived from the backend's own `eta_days` rather than invented: the design
 * states a delivery date, and a shopper reads a date far faster than "in 4
 * days". Runs only after a lookup resolves — that is, on the client, well after
 * hydration — so today's date never differs between server and client render.
 */
const etaDate = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })

export default function PincodeCheck({ className = "" }: { className?: string }) {
  const [pincode, setPincode] = useState("")
  const [result, setResult] = useState<ServiceabilityResult | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /*
   * Prefill and resolve whatever the header widget already detected, so a
   * visitor who has used it sees their delivery date immediately rather than
   * being asked for a pincode the site already knows. This is the behaviour
   * ProductDeliveryEta used to provide on its own; folding it in here means the
   * buy box has one delivery row instead of two that can disagree.
   */
  useEffect(() => {
    const stored = getStoredDeliveryLocation()
    if (!stored?.pincode) return

    setPincode(stored.pincode)

    let cancelled = false

    getServiceability(stored.pincode)
      .then((res) => {
        if (!cancelled) setResult(res)
      })
      .catch(() => {
        // Silent: the visitor never asked for this lookup, so a failure should
        // leave a plain input, not an error they did not provoke.
      })

    return () => {
      cancelled = true
    }
  }, [])

  const isValid = /^\d{6}$/.test(pincode)

  const handleCheck = async () => {
    if (!isValid || isChecking) return

    setIsChecking(true)
    setError(null)
    setResult(null)

    try {
      const res = await getServiceability(pincode)
      setResult(res)

      // An unserviceable pincode stays a local answer; it must not replace the
      // site-wide delivery location (QA BUG-007).
      if (res.pincode && res.serviceable) {
        setStoredDeliveryLocation({ pincode: res.pincode, city: res.city ?? null })
      }
    } catch {
      setError("Could not check this pincode. Please try again.")
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          // Digits only: the backend expects a bare 6-digit pincode, and
          // stripping here means a pasted "560 001" still works.
          onChange={(e) => {
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
            // The previous answer belongs to the previous pincode (QA BUG-019).
            setResult(null)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleCheck()
          }}
          aria-label="Delivery pincode"
          placeholder="Pincode"
          className="
            h-[42px]
            w-[120px]

            rounded-[10px]

            border
            border-[#e3e4ed]

            bg-white

            px-3.5

            text-[12.5px]
            tracking-[0.04em]

            text-kudlz-primary

            outline-none

            transition-colors

            placeholder:tracking-normal
            placeholder:text-[#9d9ec0]

            focus:border-kudlz-coral
          "
        />

        <button
          type="button"
          onClick={handleCheck}
          disabled={!isValid || isChecking}
          className="
            flex
            h-[42px]
            shrink-0
            items-center
            justify-center
            gap-2

            rounded-[10px]

            border
            border-[#babbd2]

            bg-white

            px-4

            text-[12px]
            font-bold

            text-kudlz-coral-ink

            transition-colors

            hover:bg-kudlz-coral-light

            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {isChecking ? (
            <Spinner className="h-4 w-4 text-kudlz-coral-ink" label="Checking pincode" />
          ) : (
            "Check delivery"
          )}
        </button>

        {/* The answer sits on the same row on a wide screen and wraps under the
            field on a narrow one, rather than always taking a line of its own. */}
        {result && (
          <p className="flex items-center gap-1.5 text-[12px] font-medium">
            <Truck className="h-4 w-4 shrink-0 text-[#5f6097]" aria-hidden="true" />

            {result.serviceable ? (
              <span className="text-[#303279]">
                {result.eta_days != null
                  ? `Delivers by ${etaDate(result.eta_days)}`
                  : `Delivers to ${result.pincode}`}
              </span>
            ) : (
              <span className="text-[#5f6097]">
                {result.message ||
                  `Not deliverable to ${result.pincode ?? "this pincode"}`}
              </span>
            )}
          </p>
        )}
      </div>

      {error && (
        <p className="mt-2 text-[11.5px] font-medium text-[#b4482f]">{error}</p>
      )}
    </div>
  )
}
