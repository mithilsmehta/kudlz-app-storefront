"use client"

import { Eye } from "@/components/icons"
import { createPortal } from "react-dom"
import { useActivePet } from "@/context/ActivePetContext"
import styles from "./VisionNotice.module.css"

export default function VisionNotice() {
  const { petVision, setPetView } = useActivePet()
  if (!petVision) return null

  return createPortal(
    <div className={styles.notice} role="region" aria-label="Pet vision mode">
      <Eye className={styles.icon} aria-hidden="true" />
      <span role="status">
        {petVision === "dogs"
          ? "Dog vision: blues and yellows, reds turn muddy."
          : "Cat vision: soft, cool and muted."}
      </span>
      <button type="button" onClick={() => setPetView(null)}>Back to Parent</button>
    </div>,
    document.body,
  )
}
