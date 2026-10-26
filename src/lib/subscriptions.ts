/**
 * Subscribe & Save display helpers.
 *
 * Dates are shown in India Standard Time whatever the shopper's device is set
 * to — they are business dates ("your next order is on 15 Oct"), and the
 * backend and the emails speak IST. IST is a fixed +05:30, so the formatter
 * pins the timeZone rather than trusting the browser.
 */

const IST = "Asia/Kolkata"

/** `15 Oct 2026` */
export const formatIstDate = (value: string | Date | null | undefined): string => {
  if (!value) return ""
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST })
}

/** `15/10/2026` */
export const formatIstNumericDate = (value: string | Date | null | undefined): string => {
  if (!value) return ""
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: IST })
}

/** `6:00 AM, 13 Oct` — how a change deadline is written, matching the reminder email. */
export const formatIstDeadline = (value: string | Date | null | undefined): string => {
  if (!value) return ""
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ""
  const time = date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST })
    .replace(/ /g, " ")
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: IST })
  return `${time}, ${day}`
}

/**
 * When the NEXT order after one placed today would be processed — for the
 * checkout summary. The backend computes the real date from the order's own
 * date, which is today, so this matches it.
 */
export const estimatedNextOrderDate = (frequencyDays: number, from: Date = new Date()): Date => {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000
  const shifted = new Date(from.getTime() + IST_OFFSET_MS)
  const midnightIst = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - IST_OFFSET_MS
  return new Date(midnightIst + frequencyDays * 24 * 60 * 60 * 1000)
}

/**
 * The gap between deliveries in words: "month", "3 months".
 *
 * Plans are set in whole months in Medusa Admin and stored as 30 days a month
 * (backend: admin/lib/subscription-config.tsx), so this is the same rounding
 * the admin shows. A plan shorter than a month (none today) still reads in days.
 */
export const frequencyPeriod = (days: number): string => {
  // Months only when exact: a 45-day plan rounded to "2 months" would read the same as the 60-day one.
  if (days >= 30 && days % 30 === 0) {
    const months = days / 30
    return months === 1 ? "month" : `${months} months`
  }
  return days === 1 ? "day" : `${days} days`
}

/** "Every 3 months". */
export const frequencyLabel = (days: number) => `Every ${frequencyPeriod(days)}`

export const paymentMethodLabel = (type: string | null | undefined) =>
  type === "upi" ? "UPI Autopay" : type === "card" ? "Card auto-pay" : "Auto-pay"
