"use client"

/**
 * The six-box one-time-code input, and the editing behaviour behind it.
 *
 * Used by the phone step of registration and by the email step at the end. They
 * were separate copies while both codes were typed on one screen; now that they
 * sit on different screens, one implementation is the only way they stay the
 * same input.
 *
 * The behaviour that matters is the small stuff: pasting a whole code fills every
 * box from wherever the cursor was, backspace in an empty box clears the one
 * before it, and the arrows move without editing. Getting these wrong is what
 * makes a code input feel broken even though it technically works.
 */

import { useEffect, useRef, useState } from "react"

export const CODE_LENGTH = 6

export function useCodeInput() {
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""))
  const boxRefs = useRef<Array<HTMLInputElement | null>>([])

  const onDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/[^\d]/g, "")
    if (!cleaned) {
      setDigits((d) => d.map((v, i) => (i === index ? "" : v)))
      return
    }
    setDigits((d) => {
      const next = [...d]
      for (let i = 0; i < cleaned.length && index + i < CODE_LENGTH; i++) {
        next[index + i] = cleaned[i]
      }
      return next
    })
    boxRefs.current[Math.min(index + cleaned.length, CODE_LENGTH - 1)]?.focus()
  }

  const onKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault()
      setDigits((d) => d.map((v, i) => (i === index - 1 ? "" : v)))
      boxRefs.current[index - 1]?.focus()
    }
    if (e.key === "ArrowLeft" && index > 0) boxRefs.current[index - 1]?.focus()
    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      boxRefs.current[index + 1]?.focus()
    }
  }

  const reset = () => setDigits(Array(CODE_LENGTH).fill(""))

  return {
    digits,
    code: digits.join(""),
    isComplete: digits.every(Boolean),
    onDigitChange,
    onKeyDown,
    boxRefs,
    reset,
  }
}

export default function CodeInput({
  label,
  input,
  autoFocus,
  disabled,
}: {
  /** Screen-reader label. The visible prompt is the page heading. */
  label: string
  input: ReturnType<typeof useCodeInput>
  autoFocus?: boolean
  disabled?: boolean
}) {
  const { digits, onDigitChange, onKeyDown, boxRefs } = input

  useEffect(() => {
    if (autoFocus) boxRefs.current[0]?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus])

  return (
    <div className="flex gap-2" role="group" aria-label={label}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            boxRefs.current[i] = el
          }}
          value={digit}
          onChange={(e) => onDigitChange(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`${label}, digit ${i + 1} of ${CODE_LENGTH}`}
          className={`h-12 min-w-0 flex-1 rounded-xl border-[1.5px] text-center text-[20px] font-bold text-kudlz-primary outline-none transition-colors focus:border-kudlz-primary focus:ring-2 focus:ring-kudlz-primary/20 disabled:opacity-60 ${
            digit ? "border-kudlz-primary bg-white" : "border-[#f2f3f8] bg-kudlz-bg"
          }`}
        />
      ))}
    </div>
  )
}
