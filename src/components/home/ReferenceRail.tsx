"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowRight } from "lucide-react"

export default function ReferenceRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState([true, false])
  useEffect(() => {
    const rail = ref.current
    if (!rail) return
    const update = () => setEnds([rail.scrollLeft < 8, rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8])
    const resize = new ResizeObserver(update)
    resize.observe(rail)
    rail.addEventListener("scroll", update, { passive: true })
    update()
    return () => { resize.disconnect(); rail.removeEventListener("scroll", update) }
  }, [children])
  const go = (direction: number) => {
    const rail = ref.current
    if (!rail) return
    rail.scrollBy({ left: direction * rail.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  return <div className="rail-wrap" data-fits={ends[0] && ends[1] ? "" : undefined}><button type="button" className="rail-arrow prev" aria-label="Previous products" disabled={ends[0]} onClick={() => go(-1)}><ArrowRight className="ico" /></button><ul ref={ref} className="rail">{children}</ul><button type="button" className="rail-arrow next" aria-label="Next products" disabled={ends[1]} onClick={() => go(1)}><ArrowRight className="ico" /></button></div>
}
