"use client"

import { CreditCard, RefreshCw, Shield, Truck, Users } from "@/components/icons"
import { useHomepage } from "@/lib/useSiteContent"

/**
 * The four reassurances (Curated & Trusted Products, Delivered with Care, Easy
 * Returns, Secure Payments): the Strapi Home Page `heroFeatures`, or the same
 * four built in when Strapi has none. Shown on the first hero slide and under
 * the order summary at checkout, from one source so they never drift apart.
 */
const FEATURES = [
  { label: "Curated & Trusted Products", Icon: Shield },
  { label: "Delivered with Care", Icon: Truck },
  { label: "Easy Exchanges", Icon: RefreshCw },
  { label: "Secure Payments", Icon: CreditCard },
]

/** CMS icon name -> component, same lookup pattern as TrustBadges.tsx's ICONS. */
const ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  users: Users,
  truck: Truck,
  "refresh-cw": RefreshCw,
  "credit-card": CreditCard,
}

export default function TrustStrip({ className = "", detailed = false }: { className?: string; detailed?: boolean }) {
  const homepage = useHomepage()

  const features =
    homepage?.heroFeatures && homepage.heroFeatures.length > 0
      ? homepage.heroFeatures.map((f) => ({ label: f.label, Icon: ICONS[f.icon ?? ""] ?? Shield }))
      : FEATURES

  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2.5 ${className}`}>
      {features.map(({ label, Icon }) => (
        <li key={label} className="flex items-center gap-1.5 text-[14px] font-medium text-[#555691] md:text-[15px]">
          <Icon className="h-4 w-4 shrink-0 text-[var(--kudlz-orange)]" aria-hidden="true" />
          {detailed ? <span>{label}<small className="mt-1 block text-[13px] font-normal">{Icon === Truck ? "Delivery options at checkout" : Icon === RefreshCw ? "See our exchange policy" : Icon === CreditCard ? "UPI, cards and wallets" : "Carefully selected for your pet"}</small></span> : label}
        </li>
      ))}
    </ul>
  )
}
