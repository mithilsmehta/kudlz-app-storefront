/**
 * The Learn page was redesigned and renamed — first to Petopedia, now to
 * Kudlz & Care (see app/kudlz-care/page.tsx). This route stays in place only
 * to redirect old bookmarks/links so they don't 404.
 *
 * It points at the current destination rather than at /petopedia, so an old
 * link resolves in one hop instead of being bounced through a name that is
 * itself retired.
 *
 * permanentRedirect (308), not redirect (307): this is a permanent rename.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default function LearnPageRedirect() {
  permanentRedirect("/kudlz-care")
}
