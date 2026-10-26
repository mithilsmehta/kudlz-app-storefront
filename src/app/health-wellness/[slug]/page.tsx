/**
 * Health & Wellness was renamed — first to Petopedia, now to Kudlz & Care
 * (see app/kudlz-care/[slug]/page.tsx).
 * This route stays in place only to redirect old bookmarks/links so they
 * don't 404 — the same treatment /learn already gets.
 *
 * permanentRedirect (308), not redirect (307): this is a permanent rename.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default async function HealthWellnessArticleRedirect({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  permanentRedirect(`/kudlz-care/${slug}`)
}
