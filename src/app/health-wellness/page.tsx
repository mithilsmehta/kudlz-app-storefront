/**
 * Health & Wellness was renamed — first to Petopedia, now to Kudlz & Care
 * (see app/kudlz-care/page.tsx).
 * This route stays in place only to redirect old bookmarks/links so they
 * don't 404 — the same treatment /learn already gets.
 *
 * permanentRedirect (308), not redirect (307): this is a permanent rename,
 * not a temporary detour, so search engines should consolidate ranking onto
 * /kudlz-care rather than re-checking this URL indefinitely.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

/*
 * The query string is carried across: Strapi-authored links still point at
 * /health-wellness?species=dog&stage=puppy#guides, and dropping the params
 * would land the visitor on the unfiltered page. (The #fragment is kept by
 * the browser on its own.)
 */
export default async function HealthWellnessRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value) ? value : value ? [value] : []) query.append(key, v)
  }
  const qs = query.toString()

  permanentRedirect(`/kudlz-care${qs ? `?${qs}` : ""}`)
}
