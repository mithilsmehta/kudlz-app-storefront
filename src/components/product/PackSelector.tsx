"use client"

/**
 * "Choose your pack" — the product page's pack picker, grouped into shelves
 * (Sizes / Value packs / Multipacks / Bulk packs) by lib/packOptions.ts.
 *
 * Presentation only. Every card is an existing Medusa variant:
 *   - a variant of this product: choosing it calls `onSelectVariant`, the same
 *     state the old pack-size buttons set, so price, stock and Add to Cart
 *     follow exactly as before;
 *   - a sibling product's variant: the card links to that product's page,
 *     where its own variant is the one Add to Cart uses.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"

import { formatCurrency } from "@/lib/currency"
import { PackCard, PackSection } from "@/lib/packOptions"

const cardClass = (card: PackCard) => `
  relative
  flex
  h-full
  w-full
  items-center
  justify-between
  gap-3

  rounded-[12px]
  border

  px-3.5
  py-3

  text-left

  transition-all

  focus:outline-none
  focus-visible:ring-2
  focus-visible:ring-[#4e508d]

  ${
    card.current
      ? "border-kudlz-coral bg-kudlz-coral-light shadow-[0_0_0_1px_#ff7b00]"
      : card.available
        ? "border-[#e3e4ed] bg-white hover:border-[#babbd2]"
        : "border-[#e6e6ef] bg-[#f2f3f8] opacity-70"
  }
`

function CardBody({ card, eyebrow }: { card: PackCard; eyebrow: string | null }) {
  return (
    <>
      <span className="min-w-0">
        {eyebrow && (
          <span
            className="
              mb-1
              block

              text-[10.5px]
              font-bold
              uppercase
              tracking-[0.08em]

              text-[#5f6097]
            "
          >
            {eyebrow}
          </span>
        )}

        {card.bestValue && (
          <span
            className="
              mb-1.5
              inline-block

              rounded-full

              bg-[#3b3d80]

              px-2
              py-[3px]

              text-[10px]
              font-bold
              uppercase
              leading-none
              tracking-[0.06em]

              text-white
            "
          >
            Best value
          </span>
        )}

        <span
          className={`
            block

            text-[15px]
            font-bold
            leading-tight

            ${card.current ? "text-kudlz-coral-ink" : "text-kudlz-primary"}
          `}
        >
          {card.headline}
        </span>

        {card.detail && (
          <span className="mt-0.5 block text-[12.5px] leading-snug text-[#5e5f97]">
            {card.detail}
          </span>
        )}

        {!card.available && (
          <span className="mt-0.5 block text-[12px] font-semibold text-[#b55b55]">
            Sold out
          </span>
        )}
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {card.amount !== null && (
          <span className="text-[15px] font-bold text-kudlz-primary">
            {formatCurrency(card.amount, card.currencyCode)}
          </span>
        )}

        {card.per100 !== null && (
          <span className="text-[11.5px] text-[#8283ae]">
            {formatCurrency(card.per100, card.currencyCode)} / 100
            {card.pack.unit}
          </span>
        )}

        <span
          aria-hidden="true"
          className={`
            flex
            h-[18px]
            w-[18px]
            items-center
            justify-center

            rounded-full
            border-2

            ${card.current ? "border-kudlz-coral" : "border-[#c5c6da]"}
          `}
        >
          {card.current && <span className="h-2 w-2 rounded-full bg-kudlz-coral" />}
        </span>
      </span>
    </>
  )
}

export default function PackSelector({
  sections,
  onSelectVariant,
}: {
  sections: PackSection[]
  onSelectVariant: (variantId: string) => void
}) {
  const t = usePageCopy("shop")
  /*
   * Shelves of one card each ("5 + 1 free" / "6 packs" / "24 packs") would
   * stack into a tall column of headings with a lone card under each. Then the
   * cards share one grid instead, each naming its own shelf.
   */
  const flatten = sections.length > 1 && sections.every((s) => s.cards.length === 1)
  const groups = flatten
    ? [
        {
          group: "all",
          heading: "",
          cards: sections.map((s) => ({ card: s.cards[0], eyebrow: s.label as string | null })),
        },
      ]
    : sections.map((s) => ({
        group: s.group as string,
        heading: s.heading,
        cards: s.cards.map((card) => ({ card, eyebrow: null as string | null })),
      }))

  return (
    <section className="mt-5" aria-labelledby="pack-selector-heading">
      <p
        id="pack-selector-heading"
        className="
          text-[12px]
          font-bold
          uppercase
          tracking-[0.08em]

          text-[#52538f]
        "
      >
        {t("shop.product.choose-pack", "Choose your pack")}
      </p>

      <div className="mt-2.5 space-y-4">
        {groups.map((section) => (
          <div key={section.group}>
            {/* A heading only earns its place when there is more than one shelf. */}
            {groups.length > 1 && (
              <p
                className="
                  mb-2
                  flex
                  items-center
                  gap-2

                  text-[13px]
                  font-semibold

                  text-[#2f3179]
                "
              >
                {section.heading}
                <span aria-hidden="true" className="h-px flex-1 bg-kudlz-border" />
              </p>
            )}

            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {section.cards.map(({ card, eyebrow }) => (
                <li key={card.variantId}>
                  {card.href && !card.current ? (
                    <Link
                      href={card.href}
                      scroll={false}
                      className={cardClass(card)}
                      aria-label={`${eyebrow ? `${eyebrow}: ` : ""}${card.headline}${card.detail ? `, ${card.detail}` : ""}${card.available ? "" : ", sold out"}`}
                    >
                      <CardBody card={card} eyebrow={eyebrow} />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectVariant(card.variantId)}
                      aria-pressed={card.current}
                      disabled={!card.available && !card.current}
                      className={cardClass(card)}
                    >
                      <CardBody card={card} eyebrow={eyebrow} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
