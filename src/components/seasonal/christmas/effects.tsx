"use client"

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { s } from "./styles"
import { ASSET, C, SantaSleigh } from "./art"

const BULBS = [C.orange, C.sky, C.o300, C.paper, C.o400, C.berry]
const PERIOD = 56

/** A scalloped wire with bulbs; bulb count follows the element's width. Glow is opacity-only and staggered. */
export function LightString({ className, dark, period = PERIOD, twinkle = true }: { className?: string; dark?: boolean; period?: number; twinkle?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [count, setCount] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setCount(Math.max(1, Math.floor(el.clientWidth / period))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [period])
  return (
    <span ref={ref} className={`${s.lights} ${dark ? s.lightsDark : ""} ${twinkle ? "" : s.still} ${className ?? ""}`} style={{ "--p": `${period}px` } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={s.bulb} style={{ "--x": `${i * period + period / 2 - 4.5}px`, "--c": BULBS[i % BULBS.length], "--d": `${(i % 4) * 0.7}s` } as CSSProperties} />
      ))}
    </span>
  )
}

/** Deterministic pseudo-random, so the layout is stable across renders. */
const rand = (seed: number) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x) }

/** CSS-only snowfall: each flake is a full-height column translated by its own height. */
export function Snowfall({ count, tone = "white", className, seed = 1 }: { count: number; tone?: "white" | "sky"; className?: string; seed?: number }) {
  if (count <= 0) return null
  return (
    <span className={`${s.snow} ${tone === "sky" ? s.snowSky : ""} ${className ?? ""}`}>
      {Array.from({ length: count }, (_, i) => {
        const r = (k: number) => rand(seed * 100 + i * 7 + k)
        const size = 7 + Math.round(r(1) * 11)
        const dur = 9 + r(2) * 9
        return <i key={i} className={`${s.flake} ${r(6) > 0.55 ? s.dot : ""}`} style={{
          "--x": `${(r(3) * 100).toFixed(2)}%`, "--s": `${size}px`, "--d": `${dur.toFixed(1)}s`, "--delay": `${(-r(4) * dur).toFixed(1)}s`,
          "--y": `${Math.round(r(5) * 90)}`, "--o": (0.55 + r(7) * 0.45).toFixed(2), "--sw": `${(2.5 + r(8) * 2.5).toFixed(1)}s`,
        } as CSSProperties} />
      })}
    </span>
  )
}

/** Stars and snowflakes bursting from a point (x/y in px within the host). */
export function Burst({ x, y, onDone, count = 12 }: { x: number; y: number; onDone: () => void; count?: number }) {
  useEffect(() => { const t = setTimeout(onDone, 1300); return () => clearTimeout(t) }, [onDone])
  return (
    <span className={s.burst} style={{ left: x, top: y }}>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + rand(i + x) * 0.5
        const dist = 46 + rand(i + y) * 50
        return <i key={i} className={s.particle} style={{ backgroundImage: `url(${ASSET(i % 3 ? "snowflake-sky" : "star")})`, "--dx": `${Math.cos(angle) * dist}px`, "--dy": `${Math.sin(angle) * dist - 20}px`, "--r": `${Math.round(rand(i) * 240 - 120)}deg`, width: i % 3 ? 14 : 18, height: i % 3 ? 14 : 24 } as CSSProperties} />
      })}
    </span>
  )
}

/**
 * Santa's sleigh flies across once per page load, shortly after the page opens; a refresh brings it back.
 * Waits while the tab is hidden; never with reduced motion. Portalled to <body> (fixed, no layout).
 */
export function SantaFlight({ firstDelayMs, scale }: { firstDelayMs: number; scale: number }) {
  const [flight, setFlight] = useState(0)
  const [flying, setFlying] = useState(false)
  // Where the sky starts: under the sticky nav as it is right now (desktop), or the very top on phones, where
  // the small sleigh crosses the navy announcement bar (the phone hero has no free band above its headline).
  const [top, setTop] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // One flight per page load: each refresh of the homepage brings Santa back once.
    let timer: ReturnType<typeof setTimeout>
    const schedule = (ms: number) => { timer = setTimeout(go, ms) }
    const go = () => {
      if (document.hidden) { schedule(4000); return } // wait until the tab is in view
      const nav = document.querySelector('nav[aria-label="Main navigation"]')
      const navBottom = nav && nav.getBoundingClientRect().height ? nav.getBoundingClientRect().bottom : 0
      setTop(window.matchMedia("(max-width: 767px)").matches ? 0 : Math.max(0, Math.round(navBottom)))
      setFlight((f) => f + 1)
      setFlying(true)
    }
    schedule(firstDelayMs)
    return () => clearTimeout(timer)
  }, [firstDelayMs])
  if (!flying) return null
  return createPortal(
    <div data-kz-festive="" aria-hidden="true" className={s.sky} style={{ "--w": `${Math.round(380 * scale)}px`, top } as CSSProperties}>
      <div key={flight} className={s.sleighTrack} onAnimationEnd={(e) => { if (e.target === e.currentTarget) setFlying(false) }}>
        <div className={s.sleighBob}><SantaSleigh className={s.sleigh} /></div>
      </div>
    </div>,
    document.body,
  )
}

/** Sets html[data-kz-season] while mounted and html[data-kz-paused] while the tab is hidden. */
export function useSeasonRoot(season: string) {
  useEffect(() => {
    const root = document.documentElement
    root.dataset.kzSeason = season
    const vis = () => root.toggleAttribute("data-kz-paused", document.hidden)
    vis()
    document.addEventListener("visibilitychange", vis)
    return () => {
      document.removeEventListener("visibilitychange", vis)
      delete root.dataset.kzSeason
      root.removeAttribute("data-kz-paused")
    }
  }, [season])
}
