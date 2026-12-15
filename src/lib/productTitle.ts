/**
 * Product naming helpers: how a title is shown next to its brand, and how titles
 * are compared for alphabetical order and for search.
 *
 * WHY: supplier sheets prefix almost every title with the brand
 * ("Natures Protection Superior Care Adult ..."). The cards print the brand on
 * a line of its own right above the title, and the brand page already says it in
 * the heading, so the same two words repeated on every card hide the part that
 * tells the products apart.
 */

/** Letters and digits only, lower case: "Nature's Protection" and "Natures Protection" compare equal. */
const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "")

/** Characters that join a brand to the rest of a title: "Brand - Name", "Brand: Name", "Brand, Name". */
const LEADING_JOINERS = /^[\s\-–—:,|.]+/

/**
 * The title without a leading copy of the brand name.
 *
 * Rule: if the title STARTS with the brand (whole words, ignoring case,
 * apostrophes, hyphens and spacing), drop those words and any joining
 * punctuation. Otherwise, and when stripping would leave fewer than 3
 * characters, the title is returned unchanged.
 */
export function stripBrandFromTitle(title: string, brand?: string | null): string {
  const key = brand ? squash(brand) : ""
  if (!key) return title
  const words = title.trim().split(/\s+/)
  let acc = ""
  for (let i = 0; i < words.length; i++) {
    acc += squash(words[i])
    if (acc === key) {
      const rest = words.slice(i + 1).join(" ").replace(LEADING_JOINERS, "").trim()
      return rest.length >= 3 ? rest : title
    }
    if (!key.startsWith(acc)) break
  }
  return title
}

/** The title as a card shows it under the brand line. */
export const displayTitle = (title: string, brand?: string | null): string => stripBrandFromTitle(title, brand)

/** Case-insensitive, accent-insensitive, number-aware (2kg before 10kg) comparison for A to Z order. */
export const compareTitles = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { sensitivity: "base", numeric: true }) || a.localeCompare(b)

/** Lower-case words with apostrophes dropped, so "nature's" finds "Natures" and vice versa. */
export const searchWords = (text: string): string[] =>
  text.toLowerCase().replace(/['’`]/g, "").split(/[^a-z0-9]+/).filter(Boolean)
