"use client"

import { usePageCopy } from "@/lib/useSiteContent"
import type { SubscriptionPlan } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { RefreshCw } from "@/components/icons"
import { frequencyLabel } from "@/lib/subscriptions"

/**
 * One-time purchase vs Subscribe & Save, on the product page.
 *
 * Only rendered for products an admin has marked subscription-eligible. The
 * price shown for the subscription is a PREVIEW of the plan's discount on the
 * current price; the backend works the real price out when the item is added
 * (and again at checkout), so nothing here can change what is charged.
 *
 * Styled like the pack-size options above it — same borders, same orange
 * selected state — so it reads as part of the same buy box.
 */
export default function SubscribeAndSave({
  plans,
  mode,
  onModeChange,
  frequencyDays,
  onFrequencyChange,
  unitPrice,
  currencyCode,
}: {
  plans: SubscriptionPlan[]
  mode: "one_time" | "subscription"
  onModeChange: (mode: "one_time" | "subscription") => void
  frequencyDays: number
  onFrequencyChange: (days: number) => void
  /** Current unit price in major units, for the preview. */
  unitPrice: number | null
  currencyCode: string
}) {
  const t = usePageCopy("shop")
  const plan = plans.find((p) => p.frequency_days === frequencyDays) ?? plans[0]
  if (!plan) return null

  const bestDiscount = Math.max(...plans.map((p) => p.discount_percent))
  const preview =
    unitPrice !== null ? formatCurrency(Math.round(unitPrice * (100 - plan.discount_percent)) / 100, currencyCode) : null

  const option = (value: "one_time" | "subscription", children: React.ReactNode) => {
    const selected = mode === value
    return (
      <label
        className={`
          flex
          cursor-pointer
          items-start
          gap-3

          rounded-[14px]

          border

          px-4
          py-3

          transition-all

          ${selected ? "border-kudlz-coral bg-[rgb(255_123_0/0.08)]" : "border-[#e3e4ed] bg-white hover:border-[#babbd2]"}
        `}
      >
        <input
          type="radio"
          name="purchase-mode"
          value={value}
          checked={selected}
          onChange={() => onModeChange(value)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-kudlz-coral"
        />
        <span className="min-w-0 flex-1">{children}</span>
      </label>
    )
  }

  return (
    <fieldset className="mt-5">
      <legend
        className="
          text-[12px]
          font-bold
          uppercase
          tracking-[0.08em]

          text-[#52538f]
        "
      >
        {t("shop.product.how-would-you-like-it", "How would you like it?")}
      </legend>

      <div className="mt-2.5 flex flex-col gap-2.5">
        {option(
          "one_time",
          <>
            <span className="block text-[14px] font-bold text-[#2f3179]">{t("shop.product.one-time", "One-time purchase")}</span>
            <span className="mt-0.5 block text-[12.5px] text-[#616399]">{t("shop.product.one-time-line", "Buy it now, reorder whenever")}</span>
          </>
        )}

        {option(
          "subscription",
          <>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="flex items-center gap-1.5 text-[14px] font-bold text-[#2f3179]">
                <RefreshCw className="h-3.5 w-3.5 text-kudlz-coral" aria-hidden="true" />
                {t("shop.product.subscribe-save", "Subscribe & Save")}
              </span>
              <span className="rounded-full bg-kudlz-coral px-2 py-0.5 text-[11.5px] font-bold text-kudlz-primary">
                {mode === "subscription" ? t("shop.product.save-pct", "Save {pct}%").replace("{pct}", String(plan.discount_percent)) : t("shop.product.save-up-to", "Save up to {pct}%").replace("{pct}", String(bestDiscount))}
              </span>
            </span>

            <span className="mt-1 block text-[12.5px] leading-5 text-[#616399]">
              {t("shop.product.subscribe-line", "Delivered automatically. Skip, change or cancel from your account before each order is charged.")}
            </span>

            {mode === "subscription" && (
              <span className="mt-3 flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#52538f]">{t("shop.product.frequency", "Frequency")}</span>
                  <select
                    value={plan.frequency_days}
                    onChange={(e) => onFrequencyChange(Number(e.target.value))}
                    aria-label={t("shop.product.delivery-frequency", "Delivery frequency")}
                    className="
                      rounded-[8px]

                      border
                      border-[#e3e4ed]

                      bg-white

                      px-2.5
                      py-1.5

                      text-[13.5px]
                      font-semibold

                      text-[#2f3179]
                    "
                  >
                    {plans.map((p) => (
                      <option key={p.frequency_days} value={p.frequency_days}>
                        {frequencyLabel(p.frequency_days)} — {t("shop.product.save-lower", "save {pct}%").replace("{pct}", String(p.discount_percent))}
                      </option>
                    ))}
                  </select>
                </span>
                {preview && (
                  <span className="text-[13px] text-[#616399]">
                    <span className="font-bold text-kudlz-coral-ink">{preview}</span> {t("shop.product.per-pack", "per pack")}
                  </span>
                )}
              </span>
            )}
          </>
        )}
      </div>
    </fieldset>
  )
}
