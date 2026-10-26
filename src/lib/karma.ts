export const KARMA_ROLES = ["I feed street dogs", "I foster rescues", "Both"] as const
export type KarmaRole = (typeof KARMA_ROLES)[number]
export type KarmaApplication = { email: string; city: string; role: KarmaRole }

export function validateKarma(value: unknown): KarmaApplication | string {
  if (!value || typeof value !== "object") return "Enter your details to join Karma."
  const data = value as Record<string, unknown>
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : ""
  const city = typeof data.city === "string" ? data.city.trim() : ""
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address."
  if (!city || city.length > 100) return "Enter your city (up to 100 characters)."
  if (!KARMA_ROLES.includes(data.role as KarmaRole)) return "Choose how you help community dogs."
  return { email, city, role: data.role as KarmaRole }
}
