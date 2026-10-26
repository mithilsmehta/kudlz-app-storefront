"use client"

import { useEffect, useRef, type RefObject } from "react"

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Keeps Tab / Shift+Tab inside a modal dialog while `active`, and hands focus
 * back to whatever opened it when the dialog closes (QA KQA-18).
 *
 * The opener is read during render, the moment `active` turns true, so it is
 * captured before the dialog's own effect moves focus to its first control.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  const opener = useRef<HTMLElement | null>(null)
  if (active && !opener.current && typeof document !== "undefined") {
    opener.current = document.activeElement as HTMLElement | null
  }

  useEffect(() => {
    if (!active) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !ref.current) return
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = ref.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKeyDown)

    return () => {
      document.removeEventListener("keydown", onKeyDown)
      const el = opener.current
      opener.current = null
      if (el?.isConnected) el.focus()
    }
  }, [active, ref])
}
