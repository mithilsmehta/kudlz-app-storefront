"use client"

import { usePageCopy, useShopLabel } from "@/lib/useSiteContent"
import Image from "next/image"
import type { PetType } from "@/lib/productFacets"

export default function PetTypeSwitch({
  selected,
  onSelect,
  className = "",
}: {
  selected: PetType | null
  onSelect: (pet: PetType) => void
  className?: string
}) {
  const t = usePageCopy("shop")
  const label = useShopLabel()
  return (
    <div
      role="group"
      aria-label={t("shop.list.shop-for-label", "Shop for")}
      className={`flex h-14 w-[258px] max-w-full shrink-0 items-center rounded-full bg-[#f0f0f7] p-1 shadow-[inset_0_2px_4px_rgba(0,2,90,0.10),0_1px_3px_rgba(0,2,90,0.06)] ${className}`}
    >
      {(["dogs", "cats"] as const).map((pet) => (
        <button
          key={pet}
          type="button"
          aria-pressed={selected === pet}
          onClick={() => onSelect(pet)}
          className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-full px-4 text-[20px] font-semibold capitalize transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7b00] motion-reduce:transition-none ${pet === "dogs" ? "flex-[1.1]" : "flex-1"} ${selected === pet ? "bg-[#00025a] text-white shadow-[0_2px_5px_rgba(0,2,90,0.16)]" : "text-[#51536e] hover:bg-white/60"}`}
        >
          <Image
            src={pet === "dogs" ? "/images/pets/dog-head.webp" : "/images/pets/cat-head.webp"}
            alt=""
            width={36}
            height={32}
            className="h-8 w-9 shrink-0 object-contain"
          />
          {pet === "dogs" ? label("Dogs") : label("Cats")}
        </button>
      ))}
    </div>
  )
}
