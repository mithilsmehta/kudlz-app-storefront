"use client"

/**
 * next/image with a fallback for Kudlz & Care.
 *
 * CMS images come from whatever host Strapi uploads to. If one 404s or its
 * host is not in next.config's remotePatterns, the card swaps to a verified
 * local photo instead of showing a broken-image icon. The container sets the
 * size (every call site uses `fill` inside an aspect-ratio box), so the swap
 * never shifts the layout.
 */

import Image, { type ImageProps } from "next/image"
import { useState } from "react"

const DEFAULT_FALLBACK = "/images/hero/dog-cat.webp"

export default function CareImage({
  src,
  fallbackSrc = DEFAULT_FALLBACK,
  alt,
  ...rest
}: Omit<ImageProps, "src"> & { src?: string; fallbackSrc?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const resolved = !src || failedSrc === src ? fallbackSrc : src

  return (
    <Image
      {...rest}
      src={resolved}
      alt={alt}
      onError={() => {
        if (resolved !== fallbackSrc) setFailedSrc(resolved)
      }}
    />
  )
}
