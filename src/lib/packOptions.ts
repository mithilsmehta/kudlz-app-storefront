/**
 * ============================================================
 * PACK OPTIONS — reading pack sizes out of existing catalogue data
 * ============================================================
 *
 * Nothing here creates or changes catalogue data. It reads titles that
 * already exist and decides how to present them.
 *
 * Why titles: in this catalogue a pack size is almost never a variant.
 * "Drools Real Chicken … Wet Food - 150gm(5+1)", "… 150gm*6" and
 * "… 150gm(24p)" are three separate Medusa products, each with one variant
 * called "Default"; the pack lives only in the product title. Where a product
 * DOES carry several variants ("100 g" / "250 g", "10 kg" / "25 kg"), the
 * variant title is the same kind of string. So one parser serves both:
 *
 *   - variants of one product    -> choosing a card switches the variant
 *   - sibling products (a family) -> choosing a card opens that product
 *
 * and both end at the same existing addToCart(variantId).
 *
 * Nothing is guessed. A "6pack" title with no unit weight shows "6 packs",
 * not "6 × 150g" borrowed from a sibling; a total is shown only when the
 * title states a unit size.
 */

export type PackUnit = "g" | "ml"

export type ParsedPack = {
  /** Size of one unit in grams or millilitres, when the title states one. */
  unitSize: number | null
  unit: PackUnit | null
  /** Units paid for. 1 when the title states no count. */
  count: number
  /** Extra units given free ("5+1" -> 1). */
  free: number
  /** Free weight stated separately ("12kg+1kg (Free Inside)"). */
  freeSize: number
}

/** `base` is the title with its pack descriptor removed, lowercased. */
export type TitleParse = { base: string; pack: ParsedPack | null }

const UNIT = String.raw`(kg|kgs|g|gm|gms|gram|grams|ml|l|ltr|litre|litres)\b`
const NUM = String.raw`(\d+(?:\.\d+)?)`

const toBase = (value: number, unit: string): { size: number; unit: PackUnit } => {
  const u = unit.toLowerCase()
  if (u.startsWith("k")) return { size: value * 1000, unit: "g" }
  if (u === "ml") return { size: value, unit: "ml" }
  if (u.startsWith("l")) return { size: value * 1000, unit: "ml" }
  return { size: value, unit: "g" }
}

/*
 * A size token. Not a word boundary at the start: in "24x100gm" the 1 follows
 * an "x", which is a word character, so `\b` would never match there. And not
 * a size after "to"/"of" — "(small breed of 5 to 10 kg)" is the dog's weight.
 */
const sizeRegex = () =>
  new RegExp(String.raw`(?<![\d.])(?<!\b(?:to|of)\s)${NUM}\s*${UNIT}`, "gi")

const COUNT_PATTERNS = [
  /\b\d+\s*[x×*]\s*\d/gi, // 24x100gm, 2 x 1kg
  /[x×*]\s*\d+\b/gi, // 150gm*6
  /\(\s*\d+\s*\+\s*\d+\s*\)/g, // (5+1)
  /\(\s*\d+\s*p\s*\)/gi, // (24p)
  /\b\d+\s*-?\s*packs?\b/gi, // 6pack, 6 packs
  /\bpack of \d+/gi, // Pack of 10
]

/** Index of the first size or count token, or -1. */
const firstTokenIndex = (text: string): number => {
  const indexes = [...text.matchAll(sizeRegex())].map((m) => m.index ?? 0)
  for (const pattern of COUNT_PATTERNS) {
    for (const match of text.matchAll(pattern)) indexes.push(match.index ?? 0)
  }
  return indexes.length ? Math.min(...indexes) : -1
}

const normaliseBase = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[\s,–—\-|:(]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()

/**
 * Splits a title into its base name and pack descriptor.
 *
 * The descriptor is everything from the first size/count token to the end,
 * which is how most pack titles here are written ("Name - 2x1kg",
 * "Name 150gm*6", "Name, 140Grams, Pack of 10 Sachet"). When the text after
 * the LAST " - " holds a token, that segment alone is the pack:
 * "Munchos … 450gm*2 - 4 Pack" is the 4-pack of a 2×450g combo, and
 * "… Creamy Treat 75g - 3kg" is the 3kg bag with a 75g treat thrown in.
 * Returns `pack: null` when the title carries no size or count — a kurta.
 */
export const parsePackTitle = (title: string): TitleParse => {
  const text = title.replace(/\s+/g, " ").trim()

  let base: string
  let descriptor: string
  const dash = [...text.matchAll(/\s[-–—]\s/g)].pop()
  const tail = dash ? text.slice((dash.index ?? 0) + dash[0].length) : ""
  if (dash && firstTokenIndex(tail) >= 0) {
    base = normaliseBase(text.slice(0, dash.index))
    descriptor = tail
  } else {
    const start = firstTokenIndex(text)
    if (start < 0) return { base: normaliseBase(text), pack: null }
    base = normaliseBase(text.slice(0, start))
    descriptor = text.slice(start)
  }

  let count = 1
  let free = 0
  let freeSize = 0
  let unitSize: number | null = null
  let unit: PackUnit | null = null

  // "N+M": a paid count plus free units — "(5+1)" or "5+1x150g".
  const offer = descriptor.match(/(\d+)\s*\+\s*(\d+)(?!\s*(?:kg|g|gm|ml|l)\b)/i)
  // "N x size", or "size x N" / "size*N".
  const leadingCount = descriptor.match(
    new RegExp(String.raw`(\d+)\s*[x×*]\s*${NUM}\s*${UNIT}`, "i")
  )
  const trailingCount = descriptor.match(
    new RegExp(String.raw`${NUM}\s*${UNIT}\s*(?:\)|\s)*[x×*]\s*(\d+)\b`, "i")
  )
  const pCount = descriptor.match(/\(\s*(\d+)\s*p\s*\)/i)
  const packCount =
    descriptor.match(/\b(\d+)\s*-?\s*packs?\b/i) ?? descriptor.match(/pack of (\d+)/i)

  if (offer) {
    count = Number(offer[1])
    free = Number(offer[2])
  } else if (leadingCount) {
    count = Number(leadingCount[1])
  } else if (trailingCount) {
    count = Number(trailingCount[3])
  } else if (pCount) {
    count = Number(pCount[1])
  } else if (packCount) {
    count = Number(packCount[1])
  }

  // "1kg 200g" is one bag of 1.2kg; "12kg+1kg(Free Inside)" is 12kg + 1kg free.
  const sizes = [...descriptor.matchAll(sizeRegex())].map((m) => ({
    ...toBase(Number(m[1]), m[2]),
    index: m.index ?? 0,
    raw: m[0],
  }))
  if (sizes.length) {
    unit = sizes[0].unit
    const freeMatch = descriptor.match(
      new RegExp(String.raw`\+\s*${NUM}\s*${UNIT}\s*\(?\s*free`, "i")
    )
    if (freeMatch) {
      const freePart = toBase(Number(freeMatch[1]), freeMatch[2])
      freeSize = freePart.unit === unit ? freePart.size : 0
      unitSize = sizes[0].size
    } else if (
      sizes.length === 2 &&
      sizes[0].unit === sizes[1].unit &&
      count === 1 &&
      /^\s*$/.test(descriptor.slice(sizes[0].index + sizes[0].raw.length, sizes[1].index))
    ) {
      unitSize = sizes[0].size + sizes[1].size
    } else {
      unitSize = sizes[0].size
    }
  }

  return { base, pack: { unitSize, unit, count, free, freeSize } }
}

/* ── Display ──────────────────────────────────────────────────────────── */

const trimNumber = (value: number, digits: number) =>
  Number.isInteger(value) ? String(value) : String(Number(value.toFixed(digits)))

export const formatSize = (size: number, unit: PackUnit): string =>
  size >= 1000
    ? `${trimNumber(size / 1000, 2)}${unit === "g" ? "kg" : "L"}`
    : `${trimNumber(size, 1)}${unit}`

/** Total quantity the shopper receives, free units included. */
export const totalSize = (pack: ParsedPack): number | null =>
  pack.unitSize === null
    ? null
    : pack.unitSize * (pack.count + pack.free) + pack.freeSize

/** "5 + 1 free", "24 packs", "1.2kg", "1 pack". */
export const packHeadline = (pack: ParsedPack): string => {
  if (pack.free > 0) return `${pack.count} + ${pack.free} free`
  if (pack.freeSize > 0 && pack.unit && pack.unitSize !== null) {
    return `${formatSize(pack.unitSize, pack.unit)} + ${formatSize(pack.freeSize, pack.unit)} free`
  }
  if (pack.count > 1) return `${pack.count} packs`
  if (pack.unitSize !== null && pack.unit) return formatSize(pack.unitSize, pack.unit)
  return "1 pack"
}

/** "6 × 150g · 900g total", "Single pack", or "" when the title gave no size. */
export const packDetail = (pack: ParsedPack): string => {
  const total = totalSize(pack)
  const units = pack.count + pack.free
  if (pack.unitSize === null || !pack.unit || total === null) return ""
  if (units > 1) {
    return `${units} × ${formatSize(pack.unitSize, pack.unit)} · ${formatSize(total, pack.unit)} total`
  }
  if (pack.freeSize > 0) return `${formatSize(total, pack.unit)} total`
  return "Single pack"
}

/* ── Grouping ─────────────────────────────────────────────────────────── */

export type PackGroup = "single" | "offer" | "multi" | "bulk"

const GROUP_ORDER: PackGroup[] = ["single", "offer", "multi", "bulk"]

/**
 * Which shelf a pack sits on, relative to its own family: "bulk" is 12+
 * units, except that the smallest multipack of a family that has larger ones
 * stays a multipack — so 12/24 cans read "Multipacks" then "Bulk packs", while
 * a lone 24-pack is bulk. "single" is one unit of any size, so a family of
 * 1kg / 3kg / 7kg bags is one shelf headed "Sizes".
 */
const groupFor = (
  pack: ParsedPack,
  smallestMulti: number,
  hasLargerMulti: boolean
): PackGroup => {
  if (pack.free > 0 || pack.freeSize > 0) return "offer"
  if (pack.count <= 1) return "single"
  if (pack.count < 12) return "multi"
  return pack.count === smallestMulti && hasLargerMulti ? "multi" : "bulk"
}

const groupHeading = (group: PackGroup, size: number): string =>
  ({
    single: size > 1 ? "Sizes" : "Single pack",
    offer: "Value packs",
    multi: "Multipacks",
    bulk: "Bulk packs",
  })[group]

/** One selectable pack: an existing variant, on this product or a sibling. */
export type PackChoice = {
  variantId: string
  /** Set for a sibling product: choosing it opens that product's page. */
  href: string | null
  pack: ParsedPack
  /** Selling price in major units, as the rest of the storefront formats it. */
  amount: number | null
  currencyCode: string
  available: boolean
  /** True for the variant currently on screen. */
  current: boolean
}

export type PackCard = PackChoice & {
  headline: string
  detail: string
  /** Price per 100g/100ml, for comparing packs; null without a size or price. */
  per100: number | null
  bestValue: boolean
}

export type PackSection = {
  group: PackGroup
  heading: string
  /** Singular, for a card that carries its own shelf name ("Value pack"). */
  label: string
  cards: PackCard[]
}

const GROUP_LABELS: Record<PackGroup, string> = {
  single: "Single pack",
  offer: "Value pack",
  multi: "Multipack",
  bulk: "Bulk pack",
}

/**
 * Orders choices into shelves. Two choices describing the same pack (the
 * catalogue has e.g. "1.2kg" and "1kg 200g" as separate products) collapse
 * into one card, keeping the one on screen, else the cheaper.
 *
 * "Best value" marks the lowest price per 100g across the family, and only
 * when at least two packs are comparable and the lowest is strictly lowest —
 * it is arithmetic on real prices, never a label someone assigned.
 */
export const buildPackSections = (choices: PackChoice[]): PackSection[] => {
  const byLabel = new Map<string, PackCard>()

  for (const choice of choices) {
    const headline = packHeadline(choice.pack)
    const detail = packDetail(choice.pack)
    const total = totalSize(choice.pack)
    const card: PackCard = {
      ...choice,
      headline,
      detail,
      per100: total && choice.amount ? (choice.amount / total) * 100 : null,
      bestValue: false,
    }
    const key = `${headline}|${detail}`
    const existing = byLabel.get(key)
    const keepNew =
      !existing ||
      (!existing.current &&
        (card.current || (card.amount ?? Infinity) < (existing.amount ?? Infinity)))
    if (keepNew) byLabel.set(key, card)
  }

  const cards = [...byLabel.values()]
  const comparable = cards.filter((c) => c.per100 !== null && c.available)
  if (comparable.length >= 2) {
    const sorted = [...comparable].sort((a, b) => a.per100! - b.per100!)
    if (sorted[0].per100! < sorted[1].per100!) sorted[0].bestValue = true
  }

  const multis = cards
    .filter((c) => c.pack.free === 0 && c.pack.freeSize === 0)
    .map((c) => c.pack.count)
    .filter((n) => n > 1)
  const smallestMulti = multis.length ? Math.min(...multis) : Infinity
  const hasLargerMulti = multis.some((n) => n > smallestMulti)

  const sections = new Map<PackGroup, PackCard[]>()
  for (const card of cards) {
    const group = groupFor(card.pack, smallestMulti, hasLargerMulti)
    sections.set(group, [...(sections.get(group) ?? []), card])
  }

  const sortKey = (c: PackCard) =>
    (totalSize(c.pack) ?? 0) + c.pack.count * 1e-3
  return GROUP_ORDER.filter((g) => sections.has(g)).map((group) => {
    const groupCards = sections.get(group)!.sort((a, b) => sortKey(a) - sortKey(b))
    return {
      group,
      heading: groupHeading(group, groupCards.length),
      label: GROUP_LABELS[group],
      cards: groupCards,
    }
  })
}
