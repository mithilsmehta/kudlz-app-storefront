"use client"

/**
 * The card under the buy box: delivery check, then the store-wide promises.
 *
 * The claims are deliberately store-wide: nothing here is per-product, and
 * nothing asserts a price, a stock level or a discount. Note what is NOT
 * claimed — "free delivery". On this storefront that depends on the order
 * (first-order and subtotal-threshold offers, see /offers), so it is decided at
 * checkout and cannot be promised on a product page.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import type { ReactNode } from "react"

import { BadgeCheck, RefreshCw, Truck } from "@/components/icons"

function Row({ Icon, title, children }: { Icon: typeof Truck; title: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[rgb(255_123_0/0.12)] text-kudlz-coral">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-kudlz-primary">{title}</p>
        <div className="mt-0.5 text-[13px] text-kudlz-muted">{children}</div>
      </div>
    </li>
  )
}

/** `vetApproved` is false for clothing, where a vet claim means nothing (QA BUG-16). */
export default function ProductAssurances({
  className = "",
  vetApproved = true,
  delivery,
}: {
  className?: string
  vetApproved?: boolean
  /** The pincode check, rendered as the card's first row. */
  delivery?: ReactNode
}) {
  const t = usePageCopy("shop")
  return (
    <ul
      className={`divide-y divide-kudlz-surface rounded-[20px] bg-white p-4 shadow-[0_8px_28px_-12px_rgba(0,2,90,0.18)] ${className}`}
    >
      {delivery && (
        <Row Icon={Truck} title={t("shop.product.delivery", "Delivery")}>
          {delivery}
        </Row>
      )}
      {vetApproved && (
        <Row Icon={BadgeCheck} title={t("shop.product.vet-approved", "Vet-approved")}>
          {t("shop.product.vet-approved-line", "Picked with our vets in mind.")}
        </Row>
      )}
      {/* Must match /return-exchange (QA BUG-002); change both together. */}
      <Row Icon={RefreshCw} title={t("shop.product.easy-returns", "Easy returns")}>
        {t("shop.product.easy-returns-line", "Damaged, defective or wrong? Tell us within 24 hours of delivery.")}
      </Row>
    </ul>
  )
}
