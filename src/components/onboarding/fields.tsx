"use client"

/**
 * Form primitives shared by the three onboarding steps and the profile page's
 * edit sheet. Kept here so a selected card looks identical wherever it appears
 * and there is one place to change the selected-state treatment.
 *
 * Styled in the KUDLZ warm palette from globals.css — maroon #00025a on cream,
 * beige hairlines, the same 20px card radius and lift-on-hover the brand and
 * product cards use — so the onboarding reads as part of the storefront rather
 * than a form bolted onto it.
 *
 * Every control is a real <button> or <input> rather than a styled <div>: that
 * is what makes them keyboard-reachable and announces their pressed state to a
 * screen reader, which a div with an onClick cannot do. Selection shows three
 * ways at once — border, tint and a tick badge — because colour alone fails
 * anyone who cannot separate the tan tint from white.
 */

import { ReactNode } from "react"
import { Check } from "@/components/icons"

/** Section heading with an optional "Optional" hint, so required is the default. */
export function FieldLabel({
  children,
  optional = false,
  hint,
}: {
  children: ReactNode
  optional?: boolean
  hint?: string
}) {
  return (
    <div className="mb-3">
      <div className="flex items-baseline gap-2">
        {/* kudlz-heading rather than a bold sans label: the serif display face
            is what marks a heading everywhere else on the storefront. */}
        <span className="kudlz-heading text-[16px] leading-tight sm:text-[17px]">
          {children}
        </span>
        {optional && (
          <span className="rounded-full bg-[#f2f3f8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7e7fab]">
            Optional
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-[14px] leading-snug text-[#5e5f97]">{hint}</p>}
    </div>
  )
}

/** Big tappable icon card — pet type, size, life stage. */
export function OptionCard({
  selected,
  onClick,
  icon,
  label,
  detail,
  accent = "bg-kudlz-surface text-kudlz-primary",
}: {
  selected: boolean
  onClick: () => void
  icon?: ReactNode
  label: string
  detail?: string
  accent?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`
        group relative flex flex-col items-center justify-center gap-2 rounded-[20px] border
        p-4 text-center transition-all duration-200 ease-out
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
        focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
        motion-reduce:transition-none motion-reduce:hover:translate-y-0
        ${
          selected
            ? "border-kudlz-primary bg-[#f2f3f8] shadow-[0_14px_30px_-18px_rgba(24,26,105,0.45)]"
            : "border-[#f2f3f8] bg-white hover:-translate-y-0.5 hover:border-[#d3d4e3] hover:shadow-[0_18px_36px_-16px_rgba(24,26,105,0.22)]"
        }
      `}
    >
      {/* Tick badge — the redundant cue that survives a colour-blind read. */}
      <span
        aria-hidden="true"
        className={`
          absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full
          bg-kudlz-primary text-white transition-all duration-200
          motion-reduce:transition-none
          ${selected ? "scale-100 opacity-100" : "scale-75 opacity-0"}
        `}
      >
        <Check className="h-3 w-3" />
      </span>

      {icon && (
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
            selected ? accent : "bg-[#f2f3f8] text-[#7e7fab] group-hover:text-[#414284]"
          }`}
        >
          {icon}
        </span>
      )}
      <span
        className={`text-[14.5px] font-semibold leading-tight ${
          selected ? "text-kudlz-primary" : "text-kudlz-primary"
        }`}
      >
        {label}
      </span>
      {detail && (
        <span className="text-[12.5px] leading-tight text-[#7e7fab]">{detail}</span>
      )}
    </button>
  )
}

/**
 * Full-width selectable row with a label and a helper line — coat type. The
 * app's size and coat rows (mobile-ios app/onboarding.tsx) have the same anatomy.
 */
export function OptionRow({
  selected,
  onClick,
  label,
  detail,
}: {
  selected: boolean
  onClick: () => void
  label: string
  detail?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`
        flex w-full items-center gap-3 rounded-[20px] border px-4 py-3.5 text-left
        transition-colors duration-200
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
        focus-visible:ring-offset-2 focus-visible:ring-offset-white
        ${
          selected
            ? "border-kudlz-primary bg-kudlz-surface"
            : "border-kudlz-surface bg-white hover:border-[#d3d4e3]"
        }
      `}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold leading-tight text-kudlz-primary">
          {label}
        </span>
        {detail && (
          <span className="mt-1 block text-[13px] leading-snug text-[#7e7fab]">{detail}</span>
        )}
      </span>
      {selected && <Check className="h-[18px] w-[18px] shrink-0 text-kudlz-primary" aria-hidden="true" />}
    </button>
  )
}

/** Pill toggle — gender, spayed/neutered, the date-mode switch. */
export function PillButton({
  selected,
  onClick,
  children,
  className = "",
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`
        inline-flex items-center justify-center gap-1.5 rounded-full border px-5 py-2.5
        text-[14.5px] font-semibold transition-colors duration-200
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
        focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
        ${
          selected
            ? "border-kudlz-primary bg-kudlz-primary text-white"
            : "border-kudlz-border bg-white text-[#5e5f97] hover:border-[#4a4b8a] hover:bg-[#f2f3f8] hover:text-kudlz-primary"
        }
        ${className}
      `}
    >
      {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </button>
  )
}

/** Multi-select chip — allergies, personality. Shows a tick when on. */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`
        inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[14px]
        font-semibold transition-colors duration-200
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
        focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
        ${
          selected
            ? "border-kudlz-primary bg-kudlz-surface text-kudlz-primary"
            : "border-kudlz-border bg-white text-[#5e5f97] hover:border-[#d3d4e3] hover:bg-[#f2f3f8]"
        }
      `}
    >
      {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </button>
  )
}

/** Text input matching the rest of the storefront's form styling. */
export function TextInput({
  value,
  onChange,
  placeholder,
  id,
  maxLength,
  autoFocus = false,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  id?: string
  maxLength?: number
  autoFocus?: boolean
}) {
  return (
    <input
      id={id}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      autoFocus={autoFocus}
      className="
        w-full rounded-[14px] border border-kudlz-border bg-white px-4 py-3.5 text-[16px]
        text-kudlz-primary transition-colors
        placeholder:text-[#9d9ec0]
        focus:border-kudlz-primary focus:outline-none focus:ring-2 focus:ring-kudlz-surface
      "
    />
  )
}
