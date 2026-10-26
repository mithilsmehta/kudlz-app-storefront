/**
 * The price panel at the top of the buy box.
 *
 * Lifted out of the two detail pages (ProductDetail, DemoProductDetail) because
 * the redesign gives price its own tinted card rather than a bare line of text,
 * and two pages rendering that card from two copies of the same markup is how
 * they drift apart.
 *
 * Every figure here is passed in, already formatted, by the caller. The MRP and
 * the discount are rendered ONLY when the caller actually has them — the
 * imported Medusa catalogue stores a single price per variant and no compare-at
 * value, so on those products this shows one number and nothing else. Deriving
 * a "was" price to strike through would be inventing a saving.
 */

export default function ProductPriceBlock({
  price,
  mrp,
  discountPct,
  note,
  className = "",
}: {
  /** Formatted selling price, e.g. "₹4,299". */
  price: string
  /** Formatted MRP, when the catalogue carries one. */
  mrp?: string | null
  /** Whole percent off, when there is a real saving to state. */
  discountPct?: number | null
  /** Small line under the price — tax note, selected pack, and so on. */
  note?: string
  className?: string
}) {
  const hasSaving = Boolean(mrp) && (discountPct ?? 0) > 0

  return (
    <div
      className={`
        rounded-[16px]

        ${className}
      `}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className="
            font-display
            text-[28px]
            font-bold
            leading-none
            tracking-[-0.02em]

            text-kudlz-primary

            md:text-[36px]
          "
        >
          {price}
        </span>

        {hasSaving && (
          <>
            <span
              className="
                text-[14px]

                text-[#9495ba]

                line-through
              "
            >
              {mrp}
            </span>

            <span
              className="
                text-[13px]
                font-bold

                text-[#4b4c8b]
              "
            >
              {discountPct}% off
            </span>
          </>
        )}
      </div>

      {note && (
        <p
          className="
            mt-1.5

            text-[11.5px]

            text-[#7e7fac]
          "
        >
          {note}
        </p>
      )}
    </div>
  )
}
