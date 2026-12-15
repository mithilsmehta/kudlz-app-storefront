// Mirrors the backend's check in apps/backend/src/api/store/karma-registrations/validation.ts.
export const KARMA_ROLES = ["I feed street dogs", "I foster rescues", "Both"] as const
export type KarmaRole = (typeof KARMA_ROLES)[number]
export type KarmaApplication = { name: string; phone: string; email: string; city: string; role: KarmaRole }

const clean = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "")

/** Bare 10-digit mobile: drops formatting, a leading +91/91 and leading zeros, like the backend's normalizePhone. */
const normalizePhone = (value: string) => {
  const digits = value.replace(/\D/g, "")
  return (digits.startsWith("91") && digits.length > 10 ? digits.slice(2) : digits).replace(/^0+/, "").slice(-10)
}

export function validateKarma(value: unknown): KarmaApplication | string {
  if (!value || typeof value !== "object") return "Enter your details to join Karma."
  const data = value as Record<string, unknown>
  const name = clean(data.name)
  const rawPhone = clean(data.phone)
  const phone = normalizePhone(rawPhone)
  const email = clean(data.email).toLowerCase()
  const city = clean(data.city)
  if (!name || name.length > 120) return "Enter your full name (up to 120 characters)."
  if (!/^[\d\s+().-]{10,20}$/.test(rawPhone) || !/^[6-9]\d{9}$/.test(phone)) return "Enter a valid 10-digit Indian mobile number."
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address."
  if (!city || city.length > 100) return "Enter your city (up to 100 characters)."
  if (!KARMA_ROLES.includes(data.role as KarmaRole)) return "Choose how you help community dogs."
  return { name, phone, email, city, role: data.role as KarmaRole }
}
