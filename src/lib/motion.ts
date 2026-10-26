const POINTER_MEDIA = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"

/** The reference's alternating, fading paw trail, mounted once for the storefront. */
export function mountPawTrail(view: Window): () => void {
  const media = view.matchMedia(POINTER_MEDIA)
  const doc = view.document
  const prints = new Map<HTMLElement, number>()
  let previous: { x: number; y: number } | null = null
  let last = 0
  let flip = false

  const clear = () => {
    previous = null
    last = 0
    for (const [print, timer] of prints) {
      view.clearTimeout(timer)
      print.remove()
    }
    prints.clear()
  }

  const move = (event: PointerEvent) => {
    if (!media.matches || doc.hidden || event.pointerType !== "mouse") return
    const now = view.performance.now()
    if (!previous) { previous = { x: event.clientX, y: event.clientY }; last = now; return }
    const dx = event.clientX - previous.x
    const dy = event.clientY - previous.y
    if (Math.hypot(dx, dy) < 90 || now - last < 60) return
    const angle = Math.atan2(dy, dx) * 180 / Math.PI + 90
    previous = { x: event.clientX, y: event.clientY }
    last = now
    flip = !flip
    const print = doc.createElement("i")
    print.className = "kudlz-pointer-paw"
    print.setAttribute("aria-hidden", "true")
    print.style.left = event.clientX + "px"
    print.style.top = event.clientY + "px"
    print.style.setProperty("--paw-angle", angle + "deg")
    print.style.setProperty("--paw-offset", (flip ? 7 : -7) + "px")
    // Keep the footprint visible on the reference's navy night section.
    const under = doc.elementFromPoint(event.clientX, event.clientY)
    if (under?.closest("#night")) print.classList.add("on-dark")
    doc.body.appendChild(print)
    prints.set(print, view.setTimeout(() => { print.remove(); prints.delete(print) }, 900))
  }

  const visibility = () => { if (doc.hidden) clear() }
  view.addEventListener("pointermove", move, { passive: true })
  view.addEventListener("blur", clear)
  doc.documentElement.addEventListener("pointerleave", clear)
  doc.addEventListener("visibilitychange", visibility)
  media.addEventListener("change", clear)
  return () => {
    view.removeEventListener("pointermove", move)
    view.removeEventListener("blur", clear)
    doc.documentElement.removeEventListener("pointerleave", clear)
    doc.removeEventListener("visibilitychange", visibility)
    media.removeEventListener("change", clear)
    clear()
  }
}
