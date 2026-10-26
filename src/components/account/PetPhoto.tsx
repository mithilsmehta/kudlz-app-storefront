"use client"

import { useState, type ReactNode } from "react"

/** A pet's photo, or `fallback` when there is none or it fails to load (QA BUG-006). */
export default function PetPhoto({
  src,
  alt,
  className,
  fallback,
}: {
  src?: string | null
  alt: string
  className?: string
  fallback: ReactNode
}) {
  const [failed, setFailed] = useState<string | null>(null)

  if (!src || failed === src) return <>{fallback}</>

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} onError={() => setFailed(src)} />
}
