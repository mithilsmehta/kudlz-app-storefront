"use client"

import Link from "next/link"

import { ShoppingCart } from "@/components/icons"
import { useCart } from "@/context/CartContext"

/** Phone header cart: round button with an item-count badge, beside the search bar. */
export default function MobileCartButton() {
  const { itemCount } = useCart()

  return (
    <Link
      prefetch={false}
      href="/cart"
      aria-label={`Cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f2f3f8] text-kudlz-primary"
    >
      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
      {itemCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--kudlz-coral)] px-1 text-[11px] font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Link>
  )
}
