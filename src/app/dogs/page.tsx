/**
 * /dogs duplicated /dog: both were full, indexable "Dogs department" pages,
 * and /dogs was never linked from anywhere in the app (confirmed via a
 * repo-wide search for "/dogs" outside this file) — an orphaned page a
 * crawler could still reach and index as separate content from /dog.
 *
 * /dog is the canonical one: it's the page every in-app link (homepage hero,
 * Shop by Pet, TopNav) actually points at, and it reads the live Medusa
 * catalogue rather than a Strapi singleton. This route stays in place only to
 * redirect old bookmarks/links so they don't 404.
 *
 * permanentRedirect (308): this consolidates ranking onto /dog rather than
 * leaving two competing URLs for the same content.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default function DogsPageRedirect() {
  permanentRedirect("/dog")
}
