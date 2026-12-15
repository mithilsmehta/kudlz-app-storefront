/**
 * ============================================================
 * SEASONAL HOMEPAGE THEMES
 * ============================================================
 *
 * One place that decides whether a festive homepage theme is live, and which
 * of its decorations are switched on. Pure functions only — no React, no
 * assets — so the homepage can ask "is Christmas on?" without downloading any
 * of Christmas. The decorations themselves live in components/seasonal and
 * are code-split; they load on the homepage only, and only while live.
 *
 * Scope: the HOMEPAGE (app/page.tsx). Nothing else imports this.
 *
 * Switching (all build-time NEXT_PUBLIC_*, so a change needs a rebuild/redeploy):
 *   NEXT_PUBLIC_SEASONAL_THEME      auto (default: follow the dates) | on (ignore dates) | off
 *   NEXT_PUBLIC_SEASONAL_START      ISO-8601 with offset, overrides the campaign start
 *   NEXT_PUBLIC_SEASONAL_END        ISO-8601 with offset, overrides the campaign end (exclusive)
 *   NEXT_PUBLIC_SEASONAL_DISABLE    comma list of feature keys to switch off, e.g. "santaSleigh,snowfall"
 *   NEXT_PUBLIC_SEASONAL_INTENSITY  full | calm | minimal
 *   NEXT_PUBLIC_SEASONAL_PREVIEW    1 = staging only: ?season=christmas|off overrides everything above
 *
 * See CHRISTMAS_THEME_CONFIGURATION.md.
 */

export type SeasonId = "christmas"

export const FESTIVE_FEATURES = [
  "headerLights",
  "logoHat",
  "santaSleigh",
  "tree",
  "giftBoxes",
  "streamers",
  "snowfall",
  "petAccessories",
  "seasonalContent",
  "offersDecor",
  "journeyDecor",
  "footerDecor",
] as const
export type FestiveFeature = (typeof FESTIVE_FEATURES)[number]
export type FestiveFeatures = Record<FestiveFeature, boolean>

export type Intensity = "full" | "calm" | "minimal"

export interface Campaign {
  id: string
  season: SeasonId
  /** Inclusive, ISO-8601 with offset. */
  start: string
  /** Exclusive, ISO-8601 with offset. */
  end: string
  features: FestiveFeatures
  intensity: Intensity
  santa: { firstDelayMs: number; intervalMs: number; maxPerSession: number }
  /** Per-device density. Mobile is < 768px, matching the site's md breakpoint. */
  device: {
    mobile: { snowflakes: number; showHeroTree: boolean; santaScale: number }
    desktop: { snowflakes: number; showHeroTree: boolean; santaScale: number }
  }
}

const ALL_ON = Object.fromEntries(FESTIVE_FEATURES.map((key) => [key, true])) as FestiveFeatures

/** Christmas 2026: Dec 15 2026 00:00 IST through Jan 2 2027 23:59 IST (Asia/Kolkata, UTC+05:30). */
export const CHRISTMAS_2026: Campaign = {
  id: "christmas-2026",
  season: "christmas",
  start: "2026-12-15T00:00:00+05:30",
  end: "2027-01-03T00:00:00+05:30",
  features: ALL_ON,
  intensity: "full",
  santa: { firstDelayMs: 9_000, intervalMs: 75_000, maxPerSession: 3 },
  device: {
    mobile: { snowflakes: 14, showHeroTree: true, santaScale: 0.62 },
    desktop: { snowflakes: 26, showHeroTree: true, santaScale: 1 },
  },
}

/** Intensity scales density and frequency; it never adds anything. */
export const INTENSITY: Record<Intensity, { snow: number; santa: boolean; twinkle: boolean }> = {
  full: { snow: 1, santa: true, twinkle: true },
  calm: { snow: 0.5, santa: true, twinkle: true },
  minimal: { snow: 0, santa: false, twinkle: false },
}

export interface SeasonEnv {
  theme?: string
  start?: string
  end?: string
  disable?: string
  intensity?: string
  preview?: string
}

/** Read here, once, so Next inlines each NEXT_PUBLIC_* literal at build time. */
export function seasonEnv(): SeasonEnv {
  return {
    theme: process.env.NEXT_PUBLIC_SEASONAL_THEME,
    start: process.env.NEXT_PUBLIC_SEASONAL_START,
    end: process.env.NEXT_PUBLIC_SEASONAL_END,
    disable: process.env.NEXT_PUBLIC_SEASONAL_DISABLE,
    intensity: process.env.NEXT_PUBLIC_SEASONAL_INTENSITY,
    preview: process.env.NEXT_PUBLIC_SEASONAL_PREVIEW,
  }
}

export interface ResolvedSeason {
  season: SeasonId | null
  features: FestiveFeatures
  intensity: Intensity
  campaign: Campaign
}

const validDate = (value: string | undefined, fallback: string) => {
  const raw = value?.trim()
  return raw && !Number.isNaN(Date.parse(raw)) ? raw : fallback
}

/** Whether `now` falls in [start, end). */
export function isWithinWindow(now: Date, start: string, end: string): boolean {
  const t = now.getTime()
  return t >= Date.parse(start) && t < Date.parse(end)
}

/**
 * The one decision. `previewParam` is the `?season=` value; it is honoured only
 * when NEXT_PUBLIC_SEASONAL_PREVIEW=1 (staging), never in production.
 */
export function resolveSeason(
  now: Date,
  env: SeasonEnv = seasonEnv(),
  previewParam?: string | null,
  campaign: Campaign = CHRISTMAS_2026,
): ResolvedSeason {
  const start = validDate(env.start, campaign.start)
  const end = validDate(env.end, campaign.end)
  const disabled = new Set((env.disable ?? "").split(",").map((s) => s.trim()).filter(Boolean))
  const features = Object.fromEntries(
    FESTIVE_FEATURES.map((key) => [key, campaign.features[key] && !disabled.has(key)]),
  ) as FestiveFeatures
  const intensity = (["full", "calm", "minimal"] as const).find((v) => v === env.intensity?.trim()) ?? campaign.intensity
  const resolved = { features, intensity, campaign: { ...campaign, start, end } }

  const mode = env.theme?.trim().toLowerCase() || "auto"
  let on = mode === "on" ? true : mode === "off" ? false : isWithinWindow(now, start, end)

  if (env.preview?.trim() === "1" && previewParam) {
    if (previewParam === campaign.season) on = true
    else if (previewParam === "off") on = false
  }
  return { ...resolved, season: on ? campaign.season : null }
}
