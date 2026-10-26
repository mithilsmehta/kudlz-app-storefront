"use client"

import Image from "next/image"
import { useEffect, useRef } from "react"

/** Supplied frame sequences: load near the viewport, stop offscreen, keep a poster on failure. */
export default function ReferenceAnimation({ directory, layers, count = 48, start = 1, mode = "loop", label, className = "" }: {
  directory: string
  layers: string
  count?: number
  start?: number
  mode?: "loop" | "scroll"
  label: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = ref.current
    const canvas = box?.querySelector("canvas")
    const ctx = canvas?.getContext("2d")
    if (!box || !canvas || !ctx) return
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const abort = new AbortController()
    const tags = layers.split(",")
    const frames: (ImageBitmap[] | undefined)[] = Array(count)
    let disposed = false, near = false, visible = false, reduced = media.matches
    let raf = 0, shown = -1, loading = false, wanted = 0
    const draw = (frame: number) => {
      // A partially loaded sequence uses the nearest complete frame.
      let index = frame
      if (!frames[index]) index = frames.findIndex(Boolean)
      if (index < 0 || shown === index) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const bitmap of frames[index]!) ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      shown = index
      box.dataset.ready = "true"
    }
    const load = async (index: number) => {
      const bitmaps: ImageBitmap[] = []
      try {
        for (const tag of tags) {
          const response = await fetch(`${directory}/${tag}${String(index + start).padStart(2, "0")}.webp`, { signal: abort.signal })
          if (!response.ok) throw new Error("Frame unavailable")
          bitmaps.push(await createImageBitmap(await response.blob()))
        }
        if (disposed) { bitmaps.forEach(b => b.close()); return }
        frames[index] = bitmaps
        if (mode === "scroll") draw(wanted)
        else if (shown < 0) draw(0)
      } catch { bitmaps.forEach(b => b.close()) }
    }
    const tick = (time: number) => {
      raf = 0
      if (disposed || reduced || !visible || document.hidden) return
      if (mode === "loop") draw(Math.floor(time / 1000 * 24) % count)
      else {
        const rect = box.getBoundingClientRect()
        const progress = Math.max(0, Math.min(1, (innerHeight - rect.top - rect.height * .3) / (innerHeight * .65 + rect.height * .2)))
        wanted = Math.round(progress * (count - 1))
        box.style.setProperty("--k", String(Math.max(0, Math.min(1, (progress - .6) / .4))))
        draw(wanted)
      }
      if (mode === "loop") raf = requestAnimationFrame(tick)
    }
    const play = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const loadRest = async () => {
      if (loading || reduced || !near || disposed) return
      loading = true
      // Limit concurrent decoding instead of requesting every frame at once.
      let next = 1
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (next < count && !disposed) { const index = next++; await load(index) }
      }))
    }
    void load(0)
    const prefetch = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) void loadRest() }, { rootMargin: "300px" })
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play() })
    prefetch.observe(box)
    observer.observe(box)
    const scroll = () => { if (!raf) play() }
    const motion = () => { reduced = media.matches; if (reduced) draw(0); else void loadRest(); play() }
    media.addEventListener("change", motion)
    document.addEventListener("visibilitychange", play)
    if (mode === "scroll") { window.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("resize", scroll) }
    return () => {
      disposed = true
      abort.abort()
      cancelAnimationFrame(raf)
      prefetch.disconnect()
      observer.disconnect()
      media.removeEventListener("change", motion)
      document.removeEventListener("visibilitychange", play)
      window.removeEventListener("scroll", scroll)
      window.removeEventListener("resize", scroll)
      frames.forEach(frame => frame?.forEach(bitmap => bitmap.close()))
    }
  }, [directory, layers, count, start, mode])

  return (
    <div ref={ref} className={`reference-animation ${className}`} role="img" aria-label={label}>
      {layers.split(",").map(tag => <Image key={tag} src={`${directory}/${tag}${String(start).padStart(2, "0")}.webp`} alt="" fill sizes="(max-width: 700px) 80vw, 550px" />)}
      <canvas width={720} height={720} aria-hidden="true" />
    </div>
  )
}
