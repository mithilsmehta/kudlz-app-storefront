"use client"

/**
 * Product artwork with the app's grey placeholder fallback. Uses next/image for
 * the responsive srcset, but falls back to a plain <img> if the host isn't in
 * next.config.js remotePatterns — a misconfigured image host should degrade to
 * a working picture, not a broken build.
 */

import Image from "next/image"
import { ReactNode, useState } from "react"
import { ShoppingBag } from "@/components/icons"

/**
 * Catalogue image URLs arrive as the supplier wrote them: protocol-relative
 * ("//host/x.png"), with spaces, or plain http. Made into an absolute https URL
 * before next/image sees them, since it rejects the first two outright.
 */
const cleanUrl = (url: string): string => {
  let out = url.trim()
  if (out.startsWith("//")) out = `https:${out}`
  if (out.startsWith("http://")) out = `https://${out.slice("http://".length)}`
  return /\s/.test(out) ? encodeURI(out) : out
}

export default function ProductImage({
  src,
  alternates,
  alt,
  sizes,
  priority = false,
  iconClassName = "h-8 w-8",
  imageClassName = "",
  fallback,
}: {
  src?: string | null
  /** Other pictures of the same product, tried in order when `src` cannot be shown. */
  alternates?: Array<string | null | undefined>
  alt: string
  sizes: string
  priority?: boolean
  iconClassName?: string
  imageClassName?: string
  /**
   * Replaces the grey bag when there is no artwork. A caller that already
   * knows what the picture was *of* — a category rail knowing the department,
   * say — can hand over a meaningful glyph on its own frame instead, so a
   * missing thumbnail reads as the thing rather than as a hole.
   */
  fallback?: ReactNode
}) {
  /*
   * Which picture is showing, and how. Each candidate is first loaded through
   * next/image; if that fails (the optimizer refuses a host that is not in
   * remotePatterns, or cannot fetch it) the same URL is tried as a plain <img>
   * straight from its host; only then does the next candidate, and finally the
   * placeholder, take over. A new `src` starts over from the first.
   */
  const candidates = [src, ...(alternates ?? [])]
    .filter((url): url is string => typeof url === "string" && url.trim() !== "")
    .map(cleanUrl)
    .filter((url, i, all) => all.indexOf(url) === i)
  const key = candidates.join("|")
  const [state, setState] = useState({ key, index: 0, raw: false })
  const current = state.key === key ? state : { key, index: 0, raw: false }
  const url = candidates[current.index]
  const failed = !url
  const onFail = () =>
    setState(current.raw ? { key, index: current.index + 1, raw: false } : { ...current, raw: true })

  if (failed) {
    if (fallback) {
      return <>{fallback}</>
    }

    return (
      <div className="flex h-full w-full items-center justify-center bg-[#f2f3f8]">
        <ShoppingBag className={`${iconClassName} text-[#9d9ec0]`} aria-hidden="true" />
      </div>
    )
  }

  if (current.raw) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- deliberate fallback when next/image cannot load the host
      <img
        key={`raw-${url}`}
        src={url}
        alt={typeof alt === "string" ? alt : ""}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={onFail}
        className={`absolute inset-0 h-full w-full object-contain ${imageClassName}`}
      />
    )
  }

  return (
    <Image
      key={url}
      src={url}
      // Guards against next/image's "missing alt" console error if a caller
      // ever gets a falsy title/alt from incomplete product data — an empty
      // (decorative) alt is a safe fallback, not a broken build.
      alt={typeof alt === "string" ? alt : ""}
      fill
      sizes={sizes}
      priority={priority}
      decoding="async"
      onError={onFail}
      className={`object-contain ${imageClassName}`}
    />
  )
}

