/**
 * Shared KUDLZ form field.
 *
 * Functionality unchanged.
 * Only styling has been updated.
 */

import React from "react"

export const fieldClass = `
  aria-[invalid=true]:border-[#b4482f]
  h-[48px]
  w-full

  rounded-[10px]

  border
  border-[#e3e4ed]

  bg-white

  px-3.5

  text-[12px]
  font-medium

  text-[#101264]

  outline-none

  transition-all

  placeholder:text-[#a0a1c1]

  hover:border-[#bbbbd3]

  focus:border-[#4e508d]
  focus:ring-2
  focus:ring-[#4e508d]/10

  disabled:cursor-not-allowed
  disabled:bg-[#f2f3f8]
  disabled:opacity-70
`

export default function FormField({
  label,
  className = "",
  trailing,
  ...inputProps
}: {
  label: string
  className?: string
  /** Control shown inside the right edge of the input, e.g. a show-password button. */
  trailing?: React.ReactNode
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span
        className="
          mb-1.5
          block

          text-[10px]
          font-semibold

          text-[#52538f]
        "
      >
        {label}
      </span>

      <span className="relative block">
        <input {...inputProps} className={trailing ? `${fieldClass} pr-12` : fieldClass} />
        {trailing && <span className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</span>}
      </span>
    </label>
  )
}
