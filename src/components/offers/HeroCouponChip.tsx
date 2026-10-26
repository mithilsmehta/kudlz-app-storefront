"use client"

import { useEffect, useState } from "react"
import { Check, Copy } from "@/components/icons"
import { getCoupons } from "@/lib/api"

/**
 * The "Your coupon code [CODE]" chip embedded in the Offers hero banner.
 * Only renders once `code` is confirmed to be a currently live Medusa
 * promotion (via getCoupons()) — an inactive code advertised in a CMS field
 * would fail at checkout, so this never shows one on faith.
 */
export default function HeroCouponChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    let cancelled = false
    getCoupons().then((coupons) => {
      if (!cancelled) setActive(coupons.some((coupon) => coupon.code.toLowerCase() === code.toLowerCase()))
    })
    return () => { cancelled = true }
  }, [code])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
    } catch {}
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  if (!active) return null

  return (
    <button
      onClick={handleCopy}
      className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 py-1.5 pl-3 pr-1.5 text-xs text-white/90 transition hover:bg-white/20"
    >
      <span>Your coupon code</span>
      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[12px] font-bold tracking-wide text-kudlz-primary">
        {code}
      </span>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/15">
        {copied ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </span>
    </button>
  )
}
