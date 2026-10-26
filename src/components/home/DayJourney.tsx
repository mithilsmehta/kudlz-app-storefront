"use client"

import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { Sunrise, Sun, Sunset, Moon, MessageSquare } from "lucide-react"
import styles from "./DayJourney.module.css"

const STOPS = [
  { id: "welcome", label: "Back to the beginning", position: 0, offset: 0, Icon: null },
  { id: "morning", label: "7:30 am · Breakfast", position: 24, offset: 5, Icon: Sunrise },
  { id: "lunch", label: "1:00 pm · Lunch", position: 36, offset: 8, Icon: Sun },
  { id: "sunset", label: "6:15 pm · Evening walk", position: 48, offset: 7, Icon: Sunset },
  { id: "dusk", label: "8:00 pm · Celebrate", position: 60, offset: 3, Icon: Moon },
  { id: "night", label: "10:30 pm · Give back", position: 76, offset: -4, Icon: Moon },
  { id: "care", label: "Kudlz & Care · Help", position: 100, offset: -12, Icon: MessageSquare },
]

/** Sections painted navy (ZipHome.module.css); the journey inverts its colours over them. */
const DARK = new Set(["dusk", "night", "care"])

/** Real-clock periods (hours, night wraps past midnight) → the stop that carries the "now" dot. */
const PERIODS = [["morning", 5, 12], ["lunch", 12, 17], ["sunset", 17, 21], ["night", 21, 29]] as const

function currentPeriod() {
  const date = new Date()
  let hour = date.getHours() + date.getMinutes() / 60
  if (hour < 5) hour += 24
  return PERIODS.find(([, from, to]) => hour >= from && hour < to)![0]
}

export default function DayJourney() {
  const [active, setActive] = useState("welcome")
  const [now, setNow] = useState<string | null>(null) // client-only: server clock/timezone differs
  useEffect(() => {
    setNow(currentPeriod())
    const timer = setInterval(() => setNow(currentPeriod()), 60_000)
    return () => clearInterval(timer)
  }, [])
  const nav = useRef<HTMLElement>(null)
  const thread = useRef<SVGPathElement>(null)
  const ball = useRef<HTMLLIElement>(null)
  const filled = useRef<SVGRectElement>(null)
  const clip = `journey-${useId().replace(/[^\w-]/g, "")}` // React ids contain ":" or "«»", awkward inside url(#…)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      // The section whose top has passed 35% of the viewport is the current one; the marker
      // travels from its stop toward the next as that section scrolls by.
      const anchor = innerHeight * .35
      const tops = STOPS.map(stop => document.getElementById(stop.id)?.getBoundingClientRect().top ?? Infinity)
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      let i = 0
      tops.forEach((top, k) => { if (top <= anchor) i = k })
      if (atEnd) i = STOPS.length - 1
      setActive(STOPS[i].id)
      const next = STOPS[i + 1]
      const step = next && Number.isFinite(tops[i + 1]) ? Math.max(0, Math.min(1, (anchor - tops[i]) / (tops[i + 1] - tops[i]))) : 0
      const box = nav.current, path = thread.current, marker = ball.current
      if (!box || !path || !marker || !box.clientHeight) return
      const y = (STOPS[i].position + step * ((next?.position ?? 0) - STOPS[i].position)) / 100 * box.clientHeight
      const target = (y + 20) / (box.clientHeight + 40) * 800 // .thread overhangs the nav by 20px each side
      let lo = 0, hi = path.getTotalLength()
      for (let n = 0; n < 16; n++) { const mid = (lo + hi) / 2; if (path.getPointAtLength(mid).y < target) lo = mid; else hi = mid }
      marker.style.top = `${y}px`
      marker.style.left = `${path.getPointAtLength(lo).x / 48 * box.clientWidth}px`
      filled.current?.setAttribute("height", String(target + 40))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    update()
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule) }
  }, [])

  return <nav ref={nav} className={styles.journey} data-tone={DARK.has(active) ? "dark" : undefined} aria-label="Your day with Kudlz">
    <svg className={styles.thread} viewBox="0 0 48 800" preserveAspectRatio="none" aria-hidden="true"><clipPath id={clip}><rect ref={filled} x="-10" y="-40" width="68" height="0" /></clipPath><path ref={thread} d="M24 -30 C24 100 32 220 32 300 S30 480 20 608 S12 730 12 830" /><path className={styles.progress} clipPath={`url(#${clip})`} d="M24 -30 C24 100 32 220 32 300 S30 480 20 608 S12 730 12 830" /></svg>
    <ol>{STOPS.map(({ id, label, position, offset, Icon }, index) => <li key={id} ref={index === 0 ? ball : undefined} className={index === 0 ? styles.traveller : undefined} style={{ "--position": `${position}%`, "--offset": `${offset}px` } as CSSProperties}>
      <a href={`#${id}`} className={index === 0 ? styles.start : `${styles.stop} ${now === id ? styles.now : ""}`} aria-label={now === id ? `${label} (now)` : label} aria-current={active === id ? "location" : undefined} onClick={event => {
        const section = document.getElementById(id)
        if (!section) return
        event.preventDefault()
        section.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" })
      }}>
        {Icon ? <Icon size={20} strokeWidth={1.7} aria-hidden="true" /> : <span className={styles.centre} />}
        <span className={styles.label}>{label}</span>
      </a>
    </li>)}</ol>
  </nav>
}
