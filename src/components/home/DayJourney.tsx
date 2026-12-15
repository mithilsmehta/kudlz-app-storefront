"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useActivePet } from "@/context/ActivePetContext"
import { mountHomeThread } from "@/lib/referenceHomeThread"
import styles from "./DayJourney.module.css"
import { useHomeCopy } from "@/lib/useSiteContent"

const STOPS = [
  { id: "morning", label: "7:30 am · Breakfast", ic: "sunrise" },
  { id: "lunch", label: "1:00 pm · Lunch", ic: "sun" },
  { id: "sunset", label: "6:15 pm · Evening walk", ic: "sunset" },
  { id: "dusk", label: "8:00 pm · Celebrate", ic: "moonstar" },
  { id: "night", label: "10:30 pm · Give back", ic: "moon" },
  { id: "care", label: "KUDLZ Care · Help", ic: "chat" },
]
const DARK = new Set(["dusk", "night", "care"])

function currentPeriod() {
  const hour = new Date().getHours()
  return hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "lunch" : hour >= 17 && hour < 21 ? "sunset" : "night"
}

export default function DayJourney() {
  const t = useHomeCopy()
  const { petView } = useActivePet()
  const species = petView === "cats" ? "cat" : "dog"
  const [mounted, setMounted] = useState(false)
  const [now, setNow] = useState("")
  const [dark, setDark] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    setNow(currentPeriod())
    const timer = setInterval(() => setNow(currentPeriod()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!mounted || !ref.current) return
    return mountHomeThread(ref.current, species, STOPS.map(stop => ({ ...stop, label: t(`journey.${stop.id}`, stop.label), now: stop.id === now })), { goTo: t("journey.go-to", "Go to {stop}"), now: t("journey.now", "now"), scroll: t("journey.scroll", "Scroll the page (drag)"), backToStart: t("journey.back-to-start", "Back to the beginning") })
  }, [mounted, species, now])

  useEffect(() => {
    if (!mounted) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setDark(DARK.has(entry.target.id))
    }, { rootMargin: "-35% 0px -64% 0px" })
    for (const id of ["welcome", ...STOPS.map(stop => stop.id)]) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [mounted])

  if (!mounted) return null
  return createPortal(
    <div className={styles.scope} data-tone={dark ? "dark" : undefined}>
      <div id="thread" ref={ref} role="navigation" aria-label={t("journey.your-day-with-kudlz", "Your day with Kudlz")} />
    </div>,
    document.body,
  )
}
