"use client"

/**
 * The first-paint loader (lib/loader.ts drives it). Server-rendered so it covers
 * the page from the first frame; runLoader then plays the water film, counts to
 * 100% once fonts, the window load and the first images are ready (capped at
 * 3s), and lens-reveals the page. Later visits in the same session skip the
 * film and just wait for ready.
 */

import { useEffect, useRef } from "react"

import { runLoader } from "@/lib/loader"

const READY_CAP_MS = 3000

/** `label` and `line` come from the root layout (Strapi: Page Text "Header & footer"). */
export default function Loader({ label = "Loading KUDLZ", line = "fetching your pet's day" }: { label?: string; line?: string }) {
  // React's dev double-mount would start two loaders on one element.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("main img")).slice(0, 2)
    const ready = Promise.all([
      document.fonts.ready,
      new Promise((r) => (document.readyState === "complete" ? r(0) : addEventListener("load", r, { once: true }))),
      ...imgs.map((i) => i.decode().catch(() => 0)),
    ])
    const cap = new Promise((r) => setTimeout(r, READY_CAP_MS))
    runLoader(Promise.race([ready, cap])).then(() => document.documentElement.classList.add("ready"))
  }, [])

  return (
    <div id="loader" role="status" aria-live="polite" aria-label={label}>
      <div className="ld-inner">
        <div className="ld-stage" />
        <p className="ld-copy">
          <span className="ld-txt">{line}</span> · <span className="ld-pct">0%</span>
        </p>
      </div>
    </div>
  )
}
