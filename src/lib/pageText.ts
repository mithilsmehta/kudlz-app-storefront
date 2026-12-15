/**
 * Built-in page content (the COPY objects and lists in the components) made editable in Strapi, line by line.
 *
 * `localize(COPY.dog, t, img, "pet-store.dog")` returns the same object with every visible line looked up in
 * Strapi (Page Text) under a key made from its path, e.g. "pet-store.dog.aisles.2.title", and every picture
 * under its path too. A line that is empty or missing in Strapi keeps the built-in text.
 *
 * `collectPageText` walks an object the same way and lists those keys with their built-in text. The Strapi sync
 * script fills Page Text from that list (scripts/page-copy.json), so the keys on both sides always match.
 */
export type Lookup = (key: string, fallback: string) => string

/** Fields that hold ids, links or filters, never text a visitor reads. */
const NOT_TEXT = new Set(["key", "keys", "id", "slug", "href", "path", "act", "handle", "url", "link", "value", "type", "color", "tone", "stage", "species", "icon", "q", "query", "filter", "category", "categories", "tags"])
const IMAGE = /^\/[^\s]+\.(webp|png|jpe?g|avif|svg)$/i
const isText = (s: string) => /[A-Za-z]{2}/.test(s) && (/\s/.test(s) || /^[A-Z]/.test(s)) && !/^(https?:|\/|#|mailto:|tel:)/.test(s)

function walk(value: unknown, path: string, field: string, visit: (kind: "text" | "image", path: string, s: string) => string): unknown {
  if (typeof value === "string") {
    if (NOT_TEXT.has(field)) return value
    if (IMAGE.test(value)) return visit("image", path, value)
    return isText(value) ? visit("text", path, value) : value
  }
  if (Array.isArray(value)) return value.map((v, i) => walk(v, `${path}.${i}`, field, visit))
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, `${path}.${k}`, k, visit)]))
  }
  return value
}

export function localize<T>(value: T, t: Lookup, img: Lookup | null, prefix: string): T {
  return walk(value, prefix, "", (kind, path, s) => (kind === "image" ? (img ? img(path, s) : s) : t(path, s))) as T
}

export function collectPageText(value: unknown, prefix: string): { lines: { key: string; text: string }[]; images: { key: string; file: string }[] } {
  const lines: { key: string; text: string }[] = [], images: { key: string; file: string }[] = []
  walk(value, prefix, "", (kind, path, s) => {
    if (kind === "image") images.push({ key: path, file: s })
    else lines.push({ key: path, text: s })
    return s
  })
  return { lines, images }
}
