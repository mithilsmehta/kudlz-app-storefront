/**
 * /cats duplicated /cat for the same reason /dogs duplicated /dog — see
 * app/dogs/page.tsx for the full explanation. /cat is canonical: it's the
 * page every in-app link actually points at, and it reads the live Medusa
 * catalogue rather than a Strapi singleton.
 *
 * permanentRedirect (308): this consolidates ranking onto /cat rather than
 * leaving two competing URLs for the same content.
 *
 * h1-check: expected 0 (renders nothing — it only redirects)
 */

import { permanentRedirect } from "next/navigation"

export default function CatsPageRedirect() {
  permanentRedirect("/cat")
}
