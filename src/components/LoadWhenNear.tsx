"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

/**
 * Mounts its children only once the spot is about to scroll into view, so a
 * section that fetches on mount (reviews, recommendations) asks the backend
 * when somebody is going to see it rather than on every page load. Without
 * IntersectionObserver it mounts straight away.
 */
export default function LoadWhenNear({
  children,
  minHeight,
  margin = "600px 0px",
}: {
  children: ReactNode
  /** Space held before mounting, so the page below does not jump. */
  minHeight?: number
  margin?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    if (typeof IntersectionObserver === "undefined") {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: margin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [near, margin])

  if (near) return <>{children}</>
  return <div ref={ref} style={minHeight ? { minHeight } : undefined} aria-hidden="true" />
}
