/**
 * Petopedia was renamed to Kudlz & Care (see app/kudlz-care/page.tsx). This
 * route stays in place only to redirect old bookmarks, shared links and
 * anything search engines still have indexed, so they don't 404.
 *
 * This is the third name the section has had — /learn and /health-wellness are
 * the earlier two, and both now point straight here's destination rather than
 * hopping through /petopedia. Chaining redirects costs a round trip and loses
 * more of whatever ranking the old URL had, so every retired name redirects
 * directly to the live one.
 *
 * permanentRedirect (308), not redirect (307): this is a permanent rename.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default function PetopediaRedirect() {
  permanentRedirect("/kudlz-care")
}
