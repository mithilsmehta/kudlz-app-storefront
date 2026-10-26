/**
 * Petopedia was renamed to Kudlz & Care (see app/kudlz-care/[slug]/page.tsx).
 * This route stays in place only to redirect old article links so they don't
 * 404. The slug is preserved, so a guide shared under the old name still opens
 * the same guide.
 *
 * permanentRedirect (308), not redirect (307): this is a permanent rename.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default async function PetopediaArticleRedirect({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  permanentRedirect(`/kudlz-care/${slug}`)
}
