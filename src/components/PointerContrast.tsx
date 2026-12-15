"use client"

import { useEffect } from "react"

/**
 * Turns the cursor white over dark (navy) backgrounds by toggling
 * <html class="cursor-light">; globals.css (KUDLZ REFERENCE POINTER) swaps
 * the cursor images. Elsewhere the system's black cursor stays.
 *
 * The background is the first solid one up the tree from the hovered element.
 * Shapes painted by pseudo-elements or masks can't be read that way, so they
 * opt in with data-cursor="light".
 */
export default function PointerContrast() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const root = document.documentElement
    let last: Element | null = null, frame = 0
    const onMove = (e: PointerEvent) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const el = document.elementFromPoint(e.clientX, e.clientY)
        if (el === last) return
        last = el
        root.classList.toggle("cursor-light", isDark(el))
      })
    }
    addEventListener("pointermove", onMove, { passive: true, capture: true })
    return () => { removeEventListener("pointermove", onMove, { capture: true }); cancelAnimationFrame(frame); root.classList.remove("cursor-light") }
  }, [])
  return null
}

function isDark(el: Element | null) {
  const tagged = el?.closest("[data-cursor]")
  if (tagged) return tagged.getAttribute("data-cursor") === "light"
  for (; el; el = el.parentElement) {
    // The homepage fades one sky colour between chapters; its data-sky-dark flag is truer than a mid-fade colour.
    if (el.hasAttribute("data-sky")) return el.hasAttribute("data-sky-dark")
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(Number)
    if (r === undefined || a < 0.5) continue
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110 // perceived brightness on 0-255; navy #00025A is ~3, orange #FF7B00 ~142
  }
  return false
}
