"use client"

import { useEffect, useState } from "react"

function getRemaining(target: string) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now())
  const totalSeconds = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}
function pad(n: number) {
  return n.toString().padStart(2, "0")
}

export default function CountdownTimer({ target }: { target: string }) {
  const [remaining, setRemaining] = useState<ReturnType<typeof getRemaining> | null>(null)

  useEffect(() => {
    setRemaining(getRemaining(target))
    const id = setInterval(() => setRemaining(getRemaining(target)), 1000)
    return () => clearInterval(id)
  }, [target])

  const boxes = [
    { label: "Days", value: remaining?.days },
    { label: "Hrs", value: remaining?.hours },
    { label: "Min", value: remaining?.minutes },
    { label: "Sec", value: remaining?.seconds },
  ]

  return (
    <div className="flex items-center gap-2" aria-live="polite">
      {boxes.map((box, i) => (
        <div key={box.label} className="flex items-center gap-2">
          <div className="flex flex-col items-center rounded-xl bg-[#252672] px-3 py-2 text-white">
            <span className="text-lg font-bold tabular-nums leading-none">
              {box.value === undefined ? "--" : pad(box.value)}
            </span>
            <span className="mt-1 text-[9.5px] uppercase tracking-wide text-white/70">
              {box.label}
            </span>
          </div>
          {i < boxes.length - 1 && <span className="text-[#5e5f97]">:</span>}
        </div>
      ))}
    </div>
  )
}
