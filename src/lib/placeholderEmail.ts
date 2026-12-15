/**
 * Signup lets a shopper "Skip for now" on the email field. The backend still needs
 * an address to create the account, so the mobile number stands in for it
 * (`9876543210@phone.kudlz.in`). It is never shown, never mailed to, and the
 * customer can add a real email later from Account → Change sign-in email.
 */
const PLACEHOLDER_DOMAIN = "phone.kudlz.in"

export const placeholderEmailFor = (phoneDigits: string): string => `${phoneDigits}@${PLACEHOLDER_DOMAIN}`

export const isPlaceholderEmail = (email?: string | null): boolean =>
  !!email && email.trim().toLowerCase().endsWith(`@${PLACEHOLDER_DOMAIN}`)

/** The address to show or prefill: "" when the account only has a stand-in. */
export const realEmail = (email?: string | null): string => (isPlaceholderEmail(email) ? "" : email ?? "")
