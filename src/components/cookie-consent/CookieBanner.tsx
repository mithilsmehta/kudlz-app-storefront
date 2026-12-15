"use client"

/**
 * The one cookie-consent surface: a fixed bottom card that opens on first
 * visit (no stored choice, collapsed) and can be reopened any time via the
 * footer cookie icon or the footer's "Cookie
 * Settings" (CookieSettingsLink.tsx) — both call openPreferences(true) so
 * they land straight on the expanded categories rather than the compact
 * summary. "Manage preferences" expands the same card in place rather than
 * opening a separate dialog, so there's only ever one surface to design,
 * test and keep in sync with ConsentContext.
 *
 * Toggle edits are staged in local state and only committed to
 * ConsentContext on "Save choices" — closing the card any other way
 * (Reject, the X, or leaving without acting) never applies a half-edited
 * toggle, since `local` is reseeded from the committed `preferences` every
 * time the panel opens.
 */

import { useEffect, useState } from "react"
import {
  BarChart2,
  Megaphone,
  Settings,
  Shield,
  X,
} from "@/components/icons"
import { useConsent, type ConsentPreferences } from "@/context/ConsentContext"
import { useCookieBanner, usePageCopy } from "@/lib/useSiteContent"

type OptionalKey = keyof Omit<ConsentPreferences, "necessary">
type OptionalPrefs = Record<OptionalKey, boolean>

/**
 * The four categories are fixed here — each key gates real behavior
 * (ConsentContext, the analytics/ads scripts). Only the title/description
 * text is CMS-editable, via useCookieBanner(); cb below reads with the
 * matching hardcoded default when Strapi has nothing for that field.
 */
export default function CookieBanner() {
  const {
    panelOpen,
    detailsOpen,
    setDetailsOpen,
    preferences,
    acceptAll,
    rejectOptional,
    savePreferences,
    closePreferences,
  } = useConsent()
  const cb = useCookieBanner()
  const t = usePageCopy("site")

  const CATEGORIES: {
    key: OptionalKey
    icon: typeof Settings
    title: string
    description: string
  }[] = [
    {
      key: "functional",
      icon: Settings,
      title: cb?.functionalTitle || "Functional",
      description:
        cb?.functionalDescription ||
        "Remembers recently viewed products, your wishlist, delivery pincode and applied coupons.",
    },
    {
      key: "analytics",
      icon: BarChart2,
      title: cb?.analyticsTitle || "Analytics",
      description:
        cb?.analyticsDescription ||
        "Helps us understand how you shop so we can improve search, recommendations and page speed.",
    },
    {
      key: "advertising",
      icon: Megaphone,
      title: cb?.advertisingTitle || "Personalization & ads",
      description:
        cb?.advertisingDescription ||
        "Powers cart-reminder messages and tailored offers, and measures ad performance across Meta and Google.",
    },
  ]
  const [local, setLocal] = useState<OptionalPrefs>({
    functional: preferences.functional,
    analytics: preferences.analytics,
    advertising: preferences.advertising,
  })

  useEffect(() => {
    if (!panelOpen) return
    setLocal({
      functional: preferences.functional,
      analytics: preferences.analytics,
      advertising: preferences.advertising,
    })
    // Re-seed only when the panel opens, not on every `preferences` change —
    // that's what makes closing without saving a no-op. detailsOpen is owned
    // by ConsentContext now, set by whichever trigger opened the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelOpen])

  if (!panelOpen) return null

  const handlePrimaryAction = () => {
    if (detailsOpen) {
      savePreferences(local)
    } else {
      acceptAll()
    }
  }

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-20 z-50 px-3 md:inset-x-auto md:bottom-5 md:left-5 md:px-0"
    >
      <div className="ml-auto max-w-[360px] rounded-[22px] bg-white p-4 shadow-[0_12px_32px_-8px_rgba(0,2,90,0.22),0_2px_6px_rgba(0,2,90,0.06)] md:mx-0 md:w-[360px]">
        <div className="flex items-start gap-2">
          {/* One sentence, as the design sets it: bold lead-in, body, then the Settings link. */}
          <p className="min-w-0 flex-1 text-[14px] leading-[1.45] text-kudlz-muted">
            <strong className="font-bold text-kudlz-primary">{cb?.title || "Just a few crumbs."}</strong>{" "}
            {cb?.body ||
              "Your bag stays on this device. Analytics and ads cookies only if you say yes."}{" "}
            <button
              type="button"
              onClick={() => setDetailsOpen(!detailsOpen)}
              aria-expanded={detailsOpen}
              className="font-bold text-kudlz-coral hover:underline"
            >
              {detailsOpen ? t("site.cookie-hide-settings", "Hide settings") : cb?.manageLabel || "Settings"}
            </button>
          </p>
          <button
            type="button"
            onClick={closePreferences}
            aria-label={t("site.cookie-close", "Close")}
            className="-mr-1 -mt-1 shrink-0 rounded-full p-1 text-kudlz-faint hover:bg-kudlz-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {detailsOpen && (
          <div className="mt-3 max-h-[50vh] divide-y divide-kudlz-divider overflow-y-auto border-t border-kudlz-divider">
            <CategoryRow
              icon={Shield}
              title={cb?.necessaryTitle || "Strictly necessary"}
              description={
                cb?.necessaryDescription ||
                "Keeps you logged in, remembers your cart, and secures checkout. Required; can't be turned off."
              }
              checked
              locked
            />
            {CATEGORIES.map((cat) => (
              <CategoryRow
                key={cat.key}
                icon={cat.icon}
                title={cat.title}
                description={cat.description}
                checked={local[cat.key]}
                onChange={(value) =>
                  setLocal((prev) => ({ ...prev, [cat.key]: value }))
                }
              />
            ))}
            <p className="pt-3 text-[13px] text-[#8283ae]">
              For the full list of cookies and how we use them, read our{" "}
              <a
                href="/cookie-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-kudlz-primary underline"
              >
                Cookie Policy
              </a>
              .
            </p>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="h-9 rounded-full bg-kudlz-coral px-5 text-[14px] font-bold text-kudlz-primary transition-colors hover:bg-kudlz-coral/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
          >
            {detailsOpen ? cb?.saveLabel || "Save choices" : cb?.acceptAllLabel || "Accept"}
          </button>
          {/* Saying no stays one tap, as easy as Accept (consent has to be a free choice). */}
          <button
            type="button"
            onClick={rejectOptional}
            className="text-[13.5px] font-semibold text-kudlz-muted hover:text-kudlz-primary hover:underline"
          >
            {cb?.rejectLabel || "Only essentials"}
          </button>
        </div>
      </div>
    </div>
  )
}

function CategoryRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  locked,
}: {
  icon: typeof Settings
  title: string
  description: string
  checked: boolean
  onChange?: (value: boolean) => void
  locked?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex items-start gap-2.5">
        <Icon
          className="mt-0.5 h-[15px] w-[15px] shrink-0 text-kudlz-primary"
          aria-hidden="true"
        />
        <div>
          <p className="text-[14px] font-semibold text-kudlz-primary">{title}</p>
          <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#8283ae]">
            {description}
          </p>
        </div>
      </div>
      {locked ? (
        <span className="mt-0.5 shrink-0 rounded-full bg-kudlz-surface px-2.5 py-1 text-[12px] font-semibold text-[#5f6097]">
          Always Active
        </span>
      ) : (
        <label className="relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange?.(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`absolute inset-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-kudlz-primary/40 peer-focus-visible:ring-offset-2 ${
              checked ? "bg-kudlz-primary" : "bg-[#d3d3e3]"
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                checked ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </span>
        </label>
      )}
    </div>
  )
}
