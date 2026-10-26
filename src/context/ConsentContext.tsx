"use client"

/**
 * Cookie consent state for the storefront. Necessary cookies (session, cart,
 * checkout, security) never depend on this — they run unconditionally, same
 * as before this file existed. Optional categories (functional, analytics,
 * advertising) default to off and only flip on when the shopper explicitly
 * chooses to, either from the first-visit panel, the floating cookie button,
 * or "Cookie Settings" in the footer. Consumers that gate a script or an SDK
 * on a category (see ConsentScripts.tsx) should read that category from here
 * rather than assuming anything is on.
 *
 * One panel, one `panelOpen` flag — there's no separate "banner" vs "modal"
 * state. The panel auto-opens on first visit (no stored choice yet) and can
 * be reopened any time after via openPreferences(), which is exactly what
 * lets CookieBanner.tsx render a single expanding card instead of a banner
 * plus a disconnected dialog.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"

export type ConsentCategory = "functional" | "analytics" | "advertising"

export interface ConsentPreferences {
  necessary: true
  functional: boolean
  analytics: boolean
  advertising: boolean
}

interface StoredConsent extends ConsentPreferences {
  version: string
  timestamp: string
}

interface ConsentContextType {
  /** False until the stored/default consent has been read on mount. */
  isReady: boolean
  preferences: ConsentPreferences
  /** True once the shopper has made an explicit choice (any of the three buttons/save). */
  hasConsented: boolean
  /** Whether the consent card is on screen — true on first visit, or after openPreferences(). */
  panelOpen: boolean
  /** Whether the card shows the expanded category toggles rather than the compact summary. */
  detailsOpen: boolean
  setDetailsOpen: (open: boolean) => void
  acceptAll: () => void
  rejectOptional: () => void
  savePreferences: (prefs: Omit<ConsentPreferences, "necessary">) => void
  /** Pass true (e.g. from "Cookie Settings") to open straight into the expanded view. */
  openPreferences: (showDetails?: boolean) => void
  closePreferences: () => void
}

/**
 * Bump this if the categories on offer, or what they cover, materially
 * change. A version mismatch with what's stored is treated as "no consent
 * recorded" so the panel reappears instead of silently carrying forward a
 * choice made under a different policy.
 */
const CONSENT_VERSION = "1.0"
const STORAGE_KEY = "kudlz-cookie-consent"

const DEFAULT_PREFERENCES: ConsentPreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  advertising: false,
}

const ConsentContext = createContext<ConsentContextType>({
  isReady: false,
  preferences: DEFAULT_PREFERENCES,
  hasConsented: false,
  panelOpen: false,
  detailsOpen: false,
  setDetailsOpen: () => {},
  acceptAll: () => {},
  rejectOptional: () => {},
  savePreferences: () => {},
  openPreferences: () => {},
  closePreferences: () => {},
})

function readStoredConsent(): StoredConsent | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredConsent
    if (parsed.version !== CONSENT_VERSION) return null
    return parsed
  } catch {
    return null
  }
}

function writeStoredConsent(prefs: ConsentPreferences) {
  const record: StoredConsent = {
    ...prefs,
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    // Private browsing / storage disabled: consent still applies for this
    // page view via state, it just won't be remembered on the next visit.
  }
}

export const ConsentProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isReady, setIsReady] = useState(false)
  const [hasConsented, setHasConsented] = useState(false)
  const [preferences, setPreferences] =
    useState<ConsentPreferences>(DEFAULT_PREFERENCES)
  const [panelOpen, setPanelOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  useEffect(() => {
    const stored = readStoredConsent()
    if (stored) {
      setPreferences({
        necessary: true,
        functional: stored.functional,
        analytics: stored.analytics,
        advertising: stored.advertising,
      })
      setHasConsented(true)
    } else {
      setPanelOpen(true)
    }
    setIsReady(true)
  }, [])

  const commit = useCallback(
    (prefs: Omit<ConsentPreferences, "necessary">) => {
      const next: ConsentPreferences = { necessary: true, ...prefs }
      setPreferences(next)
      setHasConsented(true)
      setPanelOpen(false)
      writeStoredConsent(next)
    },
    []
  )

  const acceptAll = useCallback(
    () => commit({ functional: true, analytics: true, advertising: true }),
    [commit]
  )

  const rejectOptional = useCallback(
    () => commit({ functional: false, analytics: false, advertising: false }),
    [commit]
  )

  const savePreferences = useCallback(
    (prefs: Omit<ConsentPreferences, "necessary">) => commit(prefs),
    [commit]
  )

  const openPreferences = useCallback((showDetails = false) => {
    setDetailsOpen(showDetails)
    setPanelOpen(true)
  }, [])
  const closePreferences = useCallback(() => setPanelOpen(false), [])

  return (
    <ConsentContext.Provider
      value={{
        isReady,
        preferences,
        hasConsented,
        panelOpen,
        detailsOpen,
        setDetailsOpen,
        acceptAll,
        rejectOptional,
        savePreferences,
        openPreferences,
        closePreferences,
      }}
    >
      {children}
    </ConsentContext.Provider>
  )
}

export const useConsent = () => useContext(ConsentContext)
