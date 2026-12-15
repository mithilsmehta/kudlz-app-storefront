"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { FESTIVE_FEATURES, resolveSeason, type FestiveFeatures, type ResolvedSeason } from "@/lib/seasonal"

/**
 * Which festive theme the homepage is wearing. Tiny on purpose: the homepage
 * bundle carries only this and lib/seasonal; the decorations are a separate
 * chunk (components/seasonal/christmas) loaded by HomeClient when this says so.
 *
 * The server's answer (app/page.tsx, ISR 60s) arrives as `initial` so the
 * seasonal copy is in the first HTML. The browser then re-checks once: that
 * catches a cached page served past the campaign end, and the staging-only
 * `?season=` preview.
 */
type Season = Pick<ResolvedSeason, "season" | "features" | "intensity" | "campaign">

const OFF = Object.fromEntries(FESTIVE_FEATURES.map((key) => [key, false])) as FestiveFeatures
const SeasonContext = createContext<Season | null>(null)

export function SeasonProvider({ initial, children }: { initial: Season; children: ReactNode }) {
  const [season, setSeason] = useState(initial)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("season")
    const next = resolveSeason(new Date(), undefined, param)
    if (next.season !== initial.season) setSeason(next)
  }, [initial.season])
  return <SeasonContext.Provider value={season}>{children}</SeasonContext.Provider>
}

/** `season` is null outside the campaign, off, or outside the homepage. */
export function useSeason() {
  const value = useContext(SeasonContext)
  const season = value?.season ?? null
  const features = season && value ? value.features : OFF
  return { season, features, intensity: value?.intensity ?? "full", campaign: value?.campaign, christmas: season === "christmas" }
}
