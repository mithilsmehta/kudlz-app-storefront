"use client"

/**
 * Footer triggers that reopen CookiePreferencesModal. Separate client
 * components because Footer.tsx is a server component (it fetches Strapi
 * content) and can't hold the onClick/useConsent() itself.
 */

import { Cookie } from "@/components/icons"
import { useConsent } from "@/context/ConsentContext"
import { usePageCopy } from "@/lib/useSiteContent"

export default function CookieSettingsLink() {
  const { openPreferences } = useConsent()
  const t = usePageCopy("site")

  return (
    <button
      type="button"
      onClick={() => openPreferences(true)}
      className="py-0.5 hover:underline"
    >
      {t("site.legal-cookies", "Cookie Settings")}
    </button>
  )
}

/** Cookie icon for the right end of the footer's bottom row, in flow rather than floating over content. */
export function CookieSettingsIconButton() {
  const { isReady, openPreferences } = useConsent()

  if (!isReady) return null

  return (
    <button
      type="button"
      onClick={() => openPreferences(true)}
      aria-label="Cookie preferences"
      title="Cookie preferences"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
    >
      <Cookie className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  )
}
