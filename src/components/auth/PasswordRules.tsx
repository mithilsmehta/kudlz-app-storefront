"use client"

/**
 * The live "at least 8 characters / one number or symbol / passwords match"
 * checklist.
 *
 * Rules are shown as they are met rather than as errors after a failed submit,
 * which is the difference between a form that tells you what it wants and one
 * that tells you off. The same list is exported as `passwordProblem` so the
 * submit handler refuses on exactly the rules the customer can see, and can
 * never disagree with the ticks in front of them.
 */

import { Check } from "@/components/icons"

export const MIN_PASSWORD_LENGTH = 8

const hasNumberOrSymbol = (value: string) => /[^A-Za-z]/.test(value)

export const passwordRules = (password: string, confirm: string) => [
  { label: `At least ${MIN_PASSWORD_LENGTH} characters`, met: password.length >= MIN_PASSWORD_LENGTH },
  { label: "One number or symbol", met: hasNumberOrSymbol(password) },
  { label: "Passwords match", met: password.length > 0 && password === confirm },
]

/**
 * The first unmet rule, as a sentence, or null when the password is good.
 * Returning only the first keeps the error to the one thing to fix next.
 */
export const passwordProblem = (password: string, confirm: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Your password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (!hasNumberOrSymbol(password)) {
    return "Add at least one number or symbol to your password."
  }
  if (password !== confirm) return "Both passwords must match."
  return null
}

export default function PasswordRules({
  password,
  confirm,
}: {
  password: string
  confirm: string
}) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
      {passwordRules(password, confirm).map(({ label, met }) => (
        <li key={label} className="flex items-center gap-1.5">
          {met ? (
            <Check className="h-[15px] w-[15px] shrink-0 text-kudlz-primary" aria-hidden="true" />
          ) : (
            <span
              className="h-[13px] w-[13px] shrink-0 rounded-full border-[1.5px] border-[#e3e4ed]"
              aria-hidden="true"
            />
          )}
          <span className={`text-[13.5px] ${met ? "text-kudlz-primary" : "text-[#7e7fab]"}`}>
            {label}
          </span>
          <span className="sr-only">{met ? ": met" : ": not met yet"}</span>
        </li>
      ))}
    </ul>
  )
}
