"use client"

/**
 * Takes the buy row's place when the selected variant is out of stock:
 * "Notify me when back in stock" instead of buttons that could only fail.
 *
 * Signed in, one tap — the backend uses the account's email. Signed out, the
 * tap reveals an email field first. Like ProductBuyBar it renders twice per
 * page (buy box and pinned mobile bar), so whether the shopper is already
 * waiting lives in ProductDetail and is passed in, keeping both in step.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import { useState } from "react"

import { Bell, Check } from "@/components/icons"
import Spinner from "@/components/Spinner"
import { requestRestockAlert } from "@/lib/api"

export default function NotifyMeButton({
  variantId,
  signedIn,
  waitingEmail,
  onWaiting,
  compact = false,
  className = "",
}: {
  variantId: string
  signedIn: boolean
  /** Set once the shopper is on the list; "" when signed in and the address is unknown. */
  waitingEmail: string | null
  onWaiting: (email: string) => void
  /** The pinned mobile bar: no "Out of stock" heading, no room for it. */
  compact?: boolean
  className?: string
}) {
  const t = usePageCopy("shop")
  const [askingEmail, setAskingEmail] = useState(false)
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (typedEmail?: string) => {
    setSending(true)
    setError(null)
    try {
      const result = await requestRestockAlert(variantId, typedEmail)
      onWaiting(result.email)
    } catch (e: any) {
      setError(e?.message || t("shop.product.notify-error", "Could not save your request. Please try again."))
    } finally {
      setSending(false)
    }
  }

  const heading = !compact && (
    <p className="mb-2 text-[14px] font-bold text-[#b55b55]">{t("shop.product.out-of-stock", "Out of stock")}</p>
  )

  if (waitingEmail !== null) {
    return (
      <div className={className}>
        {heading}
        <div
          role="status"
          className="
            flex
            min-h-[50px]
            items-center
            gap-2

            rounded-[11px]

            border
            border-[#4f508d]

            bg-[#f2f3f8]

            px-4
            py-2.5

            text-[13.5px]
            font-semibold
            text-[#3c3d81]
          "
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            We&apos;ll email you{waitingEmail ? <> at <strong>{waitingEmail}</strong></> : null} when it&apos;s back.
          </span>
        </div>
      </div>
    )
  }

  const buttonClass = `
    flex
    h-[50px]
    items-center
    justify-center
    gap-2

    rounded-[11px]

    bg-kudlz-coral

    px-4

    text-[13.5px]
    font-bold

    text-kudlz-primary

    shadow-[0_5px_14px_rgba(255,123,0,0.24)]

    transition-all

    hover:bg-[#ff7b00]

    disabled:cursor-not-allowed
    disabled:opacity-60
  `

  return (
    <div className={className}>
      {heading}

      {askingEmail && !signedIn ? (
        <form
          className="flex items-stretch gap-2.5"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(email.trim())
          }}
        >
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            inputMode="email"
            placeholder={t("shop.product.notify-email", "Your email")}
            aria-label={t("shop.product.notify-email-label", "Email for back-in-stock alert")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="
              h-[50px]
              min-w-0
              flex-1

              rounded-[11px]

              border
              border-[#e3e4ed]

              bg-white

              px-3.5

              text-[14px]
              text-kudlz-primary

              outline-none

              focus:border-kudlz-coral
            "
          />
          <button type="submit" disabled={sending} className={`${buttonClass} shrink-0`}>
            {sending ? <Spinner className="h-4 w-4 text-white" label={t("shop.product.saving", "Saving")} /> : t("shop.product.notify-me", "Notify me")}
          </button>
        </form>
      ) : (
        <button
          type="button"
          disabled={sending}
          onClick={() => (signedIn ? void submit() : setAskingEmail(true))}
          className={`${buttonClass} w-full`}
        >
          {sending ? (
            <Spinner className="h-4 w-4 text-white" label={t("shop.product.saving", "Saving")} />
          ) : (
            <>
              <Bell className="h-4 w-4" aria-hidden="true" />
              {t("shop.product.notify-me-long", "Notify me when back in stock")}
            </>
          )}
        </button>
      )}

      {error && (
        <p role="alert" className="mt-2 text-[13px] text-[#b55b55]">
          {error}
        </p>
      )}
    </div>
  )
}
