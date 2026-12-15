/**
 * The product's catalogue detail under "About this product": Ingredients,
 * Nutritional information, Feeding guide, How to use & safety.
 *
 * Every section renders ONLY from real catalogue data and is simply absent
 * otherwise. These are the claims someone acts on — a protein percentage, a
 * daily gram figure — and a plausible-looking invented number in front of a
 * person about to feed their dog is worse than a missing section.
 */

import type { ReactNode } from "react"

/** A two-column line in the nutrition or feeding tables. */
export interface InfoRow {
  label: string
  value: string
}

/**
 * Turns a metadata string into table rows.
 *
 * The catalogue stores these, where it stores them at all, as free text — one
 * entry per line, label and value split by a colon or a pipe
 * ("Protein: 26.0%", "26–34 kg adult dog | 320–400 g / day"). Anything that
 * does not split is dropped rather than guessed at, and a value that yields no
 * rows leaves its section out entirely.
 */
export const parseInfoRows = (value?: string | null): InfoRow[] => {
  if (!value) return []

  return value
    .split(/\r?\n|;/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.+?)\s*[:|]\s*(.+)$/)

      return match ? { label: match[1].trim(), value: match[2].trim() } : null
    })
    .filter((row): row is InfoRow => row !== null)
}

/**
 * One section. Kept private so the page cannot accidentally produce a section
 * with a heading and nothing under it — an empty `children` means the caller
 * simply does not build the entry.
 */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      className="
        border-t
        border-[#f2f3f8]

        py-6

        first:border-t-0
        first:pt-0

        md:py-7
      "
    >
      <h2
        className="
          font-display
          text-[16px]
          font-bold
          tracking-[-0.01em]

          text-kudlz-primary

          md:text-[17.5px]
        "
      >
        {title}
      </h2>

      <div className="mt-3">{children}</div>
    </section>
  )
}

/** Body copy, at the one size every section uses. */
function Text({ children }: { children: ReactNode }) {
  return (
    <p
      className="
        max-w-[860px]

        text-[14px]
        leading-[1.75]

        text-[#414284]
      "
    >
      {children}
    </p>
  )
}

/** The label/value tables — nutrition and feeding both read as one. */
function RowTable({ rows }: { rows: InfoRow[] }) {
  return (
    <dl className="max-w-[860px]">
      {rows.map((row) => (
        <div
          key={row.label}
          className="
            flex
            flex-wrap
            items-baseline
            justify-between
            gap-x-6
            gap-y-1

            border-b
            border-[#f2f3f8]

            py-2.5

            last:border-b-0
          "
        >
          <dt className="text-[13.5px] text-[#5e5f97]">{row.label}</dt>

          <dd className="text-[13.5px] font-semibold text-kudlz-primary">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * A section whose catalogue value may be either a set of label/value lines or a
 * loose paragraph. Strings are run through parseInfoRows first and fall back to
 * plain prose when they do not split into rows, so a caller can hand over
 * whatever the catalogue happens to hold without inspecting it first.
 */
type InfoValue = InfoRow[] | string | null | undefined

function InfoBody({ value }: { value: InfoValue }) {
  if (Array.isArray(value)) return <RowTable rows={value} />

  const rows = parseInfoRows(value)

  return rows.length > 0 ? <RowTable rows={rows} /> : <Text>{value}</Text>
}

/** Whether a section has anything worth giving a heading to. */
const hasContent = (value: InfoValue): boolean =>
  Array.isArray(value) ? value.length > 0 : Boolean(value?.trim())

export default function ProductInfoSections({
  ingredients,
  nutrition,
  feedingGuide,
  howToUse,
  className = "",
}: {
  /** The catalogue ingredient list, or nothing. */
  ingredients?: string | null
  nutrition?: InfoValue
  feedingGuide?: InfoValue
  /** Real storage/usage guidance from the catalogue, or nothing. */
  howToUse?: string | null
  className?: string
}) {
  if (!ingredients && !hasContent(nutrition) && !hasContent(feedingGuide) && !howToUse) return null

  return (
    <div className={className}>
      {ingredients && (
        <Section title="Ingredients">
          <Text>{ingredients}</Text>

          {/*
            Said plainly rather than buried: the list above is generic category
            copy unless the catalogue carried a real one, and somebody checking
            for an allergen needs to know to read the pack instead of trusting
            this.
          */}
          <p className="mt-3 text-[12px] italic leading-[1.6] text-[#898ab3]">
            Ingredients and nutritional information can change between batches.
            Always check the pack you receive before feeding, especially if your
            pet has a known allergy.
          </p>
        </Section>
      )}

      {hasContent(nutrition) && (
        <Section title="Nutritional information">
          <InfoBody value={nutrition} />
        </Section>
      )}

      {hasContent(feedingGuide) && (
        <Section title="Feeding guide">
          <InfoBody value={feedingGuide} />
        </Section>
      )}

      {howToUse && (
        <Section title="How to use & safety">
          <Text>{howToUse}</Text>
        </Section>
      )}
    </div>
  )
}
