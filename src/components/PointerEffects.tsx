"use client"

import { useEffect } from "react"
import { mountPawTrail } from "@/lib/motion"

export default function PointerEffects() {
  useEffect(() => mountPawTrail(window), [])
  return null
}
