/**
 * ============================================================
 * SITE URL — the storefront's canonical public origin
 * ============================================================
 *
 * The one place NEXT_PUBLIC_BASE_URL is read. metadataBase (app/layout.tsx),
 * robots.txt, the sitemap and every JSON-LD absolute URL come from here, so
 * they cannot disagree about the host.
 *
 * Development falls back to the local dev server. A PRODUCTION build or server
 * refuses to fall back: a missing or malformed value used to ship
 * http://localhost:8000 into the sitemap, robots.txt, canonicals and structured
 * data — every one of them valid-looking and pointing nowhere. Failing the
 * build is the only way that mistake gets noticed before a crawler does.
 *
 * docker-compose.yml defaults the variable to `https://${STOREFRONT_DOMAIN}`,
 * which is "https://" when the domain is blank — that parses as no host, so it
 * is treated as unset rather than accepted.
 *
 * The check runs on the server only. The browser gets the value inlined at
 * build time, so by the time a client bundle exists the build already passed it.
 */

const DEV_FALLBACK = "http://localhost:8000"

function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_URL?.trim()

  if (raw) {
    try {
      const url = new URL(raw)
      if (url.hostname) return url.origin
    } catch {
      // Malformed — handled below exactly like an unset value.
    }
  }

  if (process.env.NODE_ENV === "production" && typeof window === "undefined") {
    throw new Error(
      `NEXT_PUBLIC_BASE_URL must be set to the storefront's public origin (e.g. https://your-domain) ` +
        `for a production build — got ${raw ? `"${raw}"` : "nothing"}. ` +
        `Without it the sitemap, robots.txt, canonical URLs and JSON-LD would all point at ${DEV_FALLBACK}.`,
    )
  }

  return DEV_FALLBACK
}

/** Origin only — no path, no trailing slash. */
export const SITE_URL = resolveSiteUrl()

/** dev./staging./localhost hosts must never be indexed or they compete with production (QA SUS-01). */
export const IS_NON_PRODUCTION_HOST = /^(localhost|127\.|dev\.|staging\.)/.test(new URL(SITE_URL).hostname)
