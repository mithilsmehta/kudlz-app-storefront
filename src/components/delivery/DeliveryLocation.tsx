"use client"

/**
 * "Detect my location" widget — turns GPS (or a typed pincode) into a delivery
 * promise, backed by the warehouse routing engine on the backend
 * (apps/backend/src/lib/warehouses). See that backend route's comment for why
 * this is a geography-only ETA and not stock-aware: it has to answer before
 * there is a cart, and it has to be cheap enough to call on every homepage
 * load.
 *
 * The resolved pincode is cached in localStorage (lib/api.ts) so the pill shows
 * "Deliver to 411001" on return visits without asking again, and the product
 * page ETA line reads the same value.
 */

import { useEffect, useRef, useState } from "react"
import { MapPin, ChevronDown, Loader2 } from "@/components/icons"
import { usePageCopy } from "@/lib/useSiteContent"
import {
  getServiceability,
  getServiceabilityFromCoords,
  DELIVERY_LOCATION_EVENT,
  getStoredDeliveryLocation,
  setStoredDeliveryLocation,
  type ServiceabilityResult,
} from "@/lib/api"

function formatEta(result: ServiceabilityResult): string {
  if (!result.serviceable || result.eta_days == null) {
    return result.message || "Not deliverable to this address"
  }
  if (result.eta_days <= 1) {
    return "Delivery by tomorrow"
  }
  return `Delivery in ${result.eta_days} days`
}

/**
 * "Bengaluru, Karnataka" for the manual-entry path (city comes from a
 * best-effort Google forward-geocode of the pincode) or GPS (city comes from
 * the reverse-geocode). `state_name` alone — no city resolved, or the Google
 * call is unconfigured/failed — still beats showing nothing.
 */
function formatLocation(result: ServiceabilityResult): string {
  return [result.city, result.state_name].filter(Boolean).join(", ")
}

export default function DeliveryLocation({
  variant = "bar",
  idleLabel = "Detect location",
}: {
  /**
   * "bar" — the original full-width strip (mobile header, below the page's own
   * header row). "compact" — a narrow inline trigger for the desktop TopNav,
   * sitting beside the logo the way Blinkit/Zepto/Swiggy Instamart show a
   * delivery address next to their wordmark.
   */
  variant?: "bar" | "compact" | "header"
  /** CMS-editable label shown before any location is detected (Header > deliveryLocationLabel). */
  idleLabel?: string
}) {
  // Strapi: Page Text "Header & footer"
  const t = usePageCopy("site")
  const [open, setOpen] = useState(false)
  /*
   * Two separate flags, not one shared `loading` — GPS detection and pincode
   * lookup are independent actions a customer can trigger back-to-back (try
   * GPS, have it stall, then type a pincode while it's still resolving). One
   * shared flag disabled the pincode "Check" button for the full GPS timeout
   * with no visible reason, which read as "the button does nothing".
   */
  const [gpsLoading, setGpsLoading] = useState(false)
  const [pincodeLoading, setPincodeLoading] = useState(false)
  const loading = gpsLoading || pincodeLoading
  const [manualPincode, setManualPincode] = useState("")
  const [result, setResult] = useState<ServiceabilityResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Restore whatever was last resolved, and re-check it quietly — the ETA can
  // change (a warehouse toggled off, a config edit) even though the pincode
  // itself hasn't.
  // Also re-run when checkout picks a shipping address, so the header follows it.
  useEffect(() => {
    const restore = () => {
      const stored = getStoredDeliveryLocation()
      if (!stored) return

      getServiceability(stored.pincode)
        .then((res) => setResult({ ...res, city: res.city ?? stored.city }))
        .catch(() => {
          // Keep showing the last known pincode even if the refresh failed —
          // silently blanking a working widget on a flaky request is worse than
          // a slightly stale ETA.
          setResult({ serviceable: true, pincode: stored.pincode, zone: null, city: stored.city })
        })
    }
    restore()
    window.addEventListener(DELIVERY_LOCATION_EVENT, restore)
    return () => window.removeEventListener(DELIVERY_LOCATION_EVENT, restore)
  }, [])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const applyResult = (res: ServiceabilityResult) => {
    setResult(res)
    setError(null)
    if (res.pincode) {
      setStoredDeliveryLocation({ pincode: res.pincode, city: res.city ?? null })
    }
    if (res.serviceable) {
      setOpen(false)
    }
  }

  /**
   * `getCurrentPosition`'s error callback fires for three distinct reasons
   * (`GeolocationPositionError.code`), and they are not the same problem for
   * the customer:
   *
   *   1 PERMISSION_DENIED    — they (or a site setting) said no. Pincode is
   *                            the only way forward.
   *   2 POSITION_UNAVAILABLE — permission was granted but the OS couldn't
   *                            produce a fix. On Windows this is almost
   *                            always Settings > Privacy > Location being off
   *                            for the browser, even though the SITE's own
   *                            permission prompt was accepted — two separate
   *                            gates, and Chrome does not explain that.
   *   3 TIMEOUT              — no fix within the window below.
   *
   * Lumping all three into "access was denied" sent someone who had actually
   * granted permission looking for a browser setting that was already right.
   */
  function geolocationErrorMessage(error: GeolocationPositionError): string {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return "Location access was denied. Please enter your pincode instead."
      case error.POSITION_UNAVAILABLE:
        return "Couldn't get a location fix; check that Location is turned on for this browser in your device settings, or enter your pincode instead."
      case error.TIMEOUT:
        return "Location took too long to respond. Please enter your pincode instead."
      default:
        return "Could not detect your location. Please enter your pincode instead."
    }
  }

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser doesn't support location detection. Please enter your pincode.")
      return
    }

    setGpsLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await getServiceabilityFromCoords(coords.latitude, coords.longitude)
          applyResult(res)
        } catch {
          setError("Could not check delivery availability. Please enter your pincode.")
        } finally {
          setGpsLoading(false)
        }
      },
      (geoError) => {
        setGpsLoading(false)
        setError(geolocationErrorMessage(geoError))
      },
      /*
       * enableHighAccuracy: false is deliberate, not a default left alone.
       * True asks the OS for a GPS-chip-level fix, which most desktops don't
       * have — the browser then hangs until `timeout` and reports
       * POSITION_UNAVAILABLE, even with Location services on and the site
       * permission granted. All this needs is which PINCODE the customer is
       * in, which the coarser Wi-Fi/IP-based fix answers in a couple of
       * seconds — the same one Google Maps uses by default.
       */
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    )
  }

  const submitPincode = async (event: React.FormEvent) => {
    event.preventDefault()
    const digits = manualPincode.trim()

    if (!/^\d{6}$/.test(digits)) {
      setError("Enter a valid 6-digit pincode.")
      return
    }

    setPincodeLoading(true)
    setError(null)

    try {
      const res = await getServiceability(digits)
      applyResult(res)
    } catch {
      setError("Could not check that pincode. Please try again.")
    } finally {
      setPincodeLoading(false)
    }
  }

  const isHeader = variant === "header"
  const isCompact = variant === "compact" || isHeader

  return (
    <div ref={containerRef} className="relative max-md:static">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          isHeader
            ? "flex w-full min-w-0 items-center gap-2.5 rounded-xl py-2 text-left transition-colors hover:bg-[#fdf3e6]"
            : isCompact
            ? "flex max-w-[220px] max-md:max-w-full items-center gap-2 rounded-full px-2 py-1.5 text-left transition-colors hover:bg-[#f2f3f8]"
            : /*
               * Small pill for the phone header, which shares its row with the
               * menu, pet-view switch and chat: pincode + short ETA only. The
               * city/state and full ETA are repeated in the panel below.
               */
              `
              flex max-w-full items-center gap-1.5
              rounded-full border border-kudlz-border bg-kudlz-bg
              px-2.5 py-1 text-left
              transition-colors hover:border-[#c9cadc]
            `
        }
        aria-expanded={open}
        aria-label={
          !isCompact && result?.serviceable
            ? `Deliver to ${result.pincode}. ${formatEta(result)}. Change location`
            : undefined
        }
      >
        <MapPin className={isHeader ? "h-[22px] w-[22px] shrink-0 text-[#ff7b00]" : "h-4 w-4 shrink-0 text-kudlz-primary"} aria-hidden="true" />

        <span className="min-w-0 flex-1 leading-tight">
          {isHeader ? (
            <>
              <span className="block text-[13px] font-normal text-[#717390]">{t("site.deliver-to", "Deliver to")}</span>
              <span className="block truncate text-[16px] font-bold text-kudlz-primary">
                {loading ? t("site.checking", "Checking…") : result ? result.serviceable ? [result.city, result.pincode].filter(Boolean).join(" ") : t("site.not-deliverable", "Not deliverable") : idleLabel}
              </span>
            </>
          ) : loading ? (
            <span className="block truncate text-[13px] font-medium text-[#5e5f97]">
              {t("site.checking", "Checking…")}
            </span>
          ) : result ? (
            <span className="block">
              <span className="block truncate text-[13px] font-semibold text-kudlz-primary">
                {result.serviceable
                  ? isCompact
                    ? `${t("site.deliver-to", "Deliver to")} ${result.pincode}${formatLocation(result) ? ` · ${formatLocation(result)}` : ""}`
                    : result.pincode
                  : `${result.pincode ?? t("site.not-deliverable", "Not deliverable")}`}
              </span>
              <span className="block truncate text-[11px] text-[#898ab3]">
                {!isCompact && result.serviceable && result.eta_days != null
                  ? result.eta_days <= 1
                    ? "Tomorrow"
                    : `${result.eta_days} days`
                  : formatEta(result)}
              </span>
            </span>
          ) : (
            <span className="block truncate text-[13px] font-semibold text-kudlz-primary">
              {idleLabel}
            </span>
          )}
        </span>

        {/* Bar drops the chevron: the pill already reads as tappable, and its row is tight. */}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#898ab3] transition-transform ${open ? "rotate-180" : ""} ${isCompact ? "" : "hidden"}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={
            isCompact
              ? "absolute left-0 top-[calc(100%+8px)] z-30 w-[300px] max-w-[calc(100vw-5rem)] max-md:right-0 max-md:w-auto max-md:max-w-none rounded-2xl border border-[#f2f3f8] bg-white p-4 shadow-[0_18px_40px_rgba(28,30,108,0.12)]"
              : `
              absolute left-0 top-[calc(100%+8px)] z-30 w-[280px]
              rounded-2xl border border-[#f2f3f8] bg-white p-4
              shadow-[0_18px_40px_rgba(28,30,108,0.12)]
            `
          }
        >
          {/*
           * The compact trigger truncates the city/state to fit beside the
           * logo — this repeats it in full, since the panel has the room.
           */}
          {result?.serviceable && (
            <p className="mb-3 text-[13px] leading-snug text-[#5e5f97]">
              Delivering to <span className="font-semibold text-kudlz-primary">{result.pincode}</span>
              {formatLocation(result) && <>, {formatLocation(result)}</>}
            </p>
          )}

          {/*
           * HIDDEN FOR NOW — "Use my current location" (GPS) and the "or"
           * divider that separated it from the pincode form. Only the pincode
           * entry below is wanted at the moment; uncomment this block to bring
           * the GPS path back.
           *
           * The divider is commented out together with the button on purpose:
           * on its own it would separate the heading from the form and read as
           * a stray rule across the panel.
           *
           * detectLocation() and the gpsLoading state are deliberately LEFT IN
           * PLACE above rather than removed, so restoring this is uncommenting
           * these lines and nothing else.
           *
          <button
            type="button"
            onClick={detectLocation}
            disabled={gpsLoading}
            className="
              flex w-full items-center justify-center gap-2
              rounded-xl bg-kudlz-primary px-4 py-2.5
              text-[14px] font-semibold text-white
              transition-opacity hover:opacity-90 disabled:opacity-60
            "
          >
            {gpsLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <MapPin className="h-4 w-4" aria-hidden="true" />
            )}
            Use my current location
          </button>

          <div className="my-3 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#f2f3f8]" />
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#898ab3]">or</span>
            <span className="h-px flex-1 bg-[#f2f3f8]" />
          </div>
          */}

          <form onSubmit={submitPincode} className="flex gap-2">
            <input
              value={manualPincode}
              onChange={(e) => setManualPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="Enter 6-digit pincode"
              maxLength={6}
              className="
                min-w-0 flex-1 rounded-xl border border-kudlz-border
                px-3 py-2.5 text-[14px] text-kudlz-primary
                outline-none focus:border-[#a6a7c5]
              "
            />
            <button
              type="submit"
              disabled={pincodeLoading}
              className="
                shrink-0 rounded-xl bg-kudlz-primary px-4 py-2.5
                text-[14px] font-semibold text-white
                transition-opacity hover:opacity-90 disabled:opacity-60
              "
            >
              {pincodeLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Check"}
            </button>
          </form>

          {error && <p className="mt-2 text-[12.5px] text-[#b3453a]">{error}</p>}
        </div>
      )}
    </div>
  )
}
