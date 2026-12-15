"use client"

import Image from "next/image"
import { useEffect, useMemo, useRef } from "react"
import { useHomeImage } from "@/lib/useSiteContent"

/**
 * Supplied frame sequences: load near the viewport, stop offscreen, keep a poster on failure.
 * With `name`, every frame can be replaced in Strapi (Home Page > Page pictures, key anim.<name>.<file>, e.g.
 * anim.bowl.b00); a frame Strapi does not have, or that fails to load, comes from `directory` as before.
 */
export default function ReferenceAnimation({ name, directory, layers, count = 48, start = 1, mode = "loop", label, className = "" }: {
  name?: string
  directory: string
  layers: string
  count?: number
  start?: number
  mode?: "loop" | "scroll"
  label: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const img = useHomeImage()
  const file = (tag: string, index: number) => `${tag}${String(index + start).padStart(2, "0")}`
  // [Strapi or built-in address, built-in address] for every frame and layer
  const sources = layers.split(",").map((tag) => Array.from({ length: count }, (_, index) => {
    const own = `${directory}/${file(tag, index)}.webp`
    return [name ? img(`anim.${name}.${file(tag, index)}`, own) : own, own] as const
  }))
  const sourceKey = useMemo(() => sources.map((layer) => layer.map(([url]) => url).join(",")).join("|"), [sources])
  const sourcesRef = useRef(sources)
  sourcesRef.current = sources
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
        for (let layer = 0; layer < tags.length; layer++) {
          const [url, own] = sourcesRef.current[layer][index]
          let response = await fetch(url, { signal: abort.signal }).catch(() => null)
          if ((!response || !response.ok) && url !== own) response = await fetch(own, { signal: abort.signal })
          if (!response || !response.ok) throw new Error("Frame unavailable")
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
  }, [directory, layers, count, start, mode, sourceKey])

  return (
    <div ref={ref} className={`reference-animation ${className}`} role="img" aria-label={label}>
      {layers.split(",").map((tag, layer) => <Image key={tag} src={sources[layer][0][0]} alt="" fill sizes="(max-width: 700px) 80vw, 550px" unoptimized={sources[layer][0][0].startsWith("http")} />)}
      <canvas width={720} height={720} aria-hidden="true" />
    </div>
  )
}
