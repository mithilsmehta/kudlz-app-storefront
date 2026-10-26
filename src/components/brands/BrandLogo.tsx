import Image from "next/image"

import type { Brand } from "@/lib/brands"
import { PawPrint } from "@/components/icons"

/**
 * The brand mark used everywhere in Shop by Brand — logo wall, brand page and
 * the "shop other brands" strip. It owns only what goes *inside* the tile; the
 * tile's own size, radius and background stay with the caller.
 *
 * `object-contain` is what guarantees the mark is never stretched or cropped:
 * the logos have very different aspect ratios and each is fitted, not filled.
 *
 * A brand with no logo file (one the catalogue names but the registry has no
 * artwork for yet) gets a generated wordmark instead of bare initials: its
 * name set in the display face, in a colour that stays the same for that brand
 * on every page.
 */

/** Warm, AA-on-tint pairs the wordmark picks from, keyed off the name. */
const WORDMARK_PALETTE = [
  { ink: "#00025a", ground: "#f2f3f8" },
  { ink: "#4f508d", ground: "#f2f3f8" },
  { ink: "#454787", ground: "#f2f3f8" },
  { ink: "#1f6b45", ground: "#f2f3f8" },
  { ink: "#4e508d", ground: "#f2f3f8" },
  { ink: "#8a1c3b", ground: "#f2f3f8" },
]

export const wordmarkColours = (brand: Pick<Brand, "name" | "accent" | "tint">) => {
  if (brand.accent) return { ink: brand.accent, ground: brand.tint ?? "#f2f3f8" }
  let hash = 0
  for (const ch of brand.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return WORDMARK_PALETTE[hash % WORDMARK_PALETTE.length]
}

export default function BrandLogo({
  brand,
  sizes,
  className = "",
}: {
  brand: Pick<Brand, "name" | "logo" | "accent" | "tint">
  /** Passed straight to next/image so it picks a sensibly sized source. */
  sizes: string
  /** Padding for the logo inside the tile — varies with tile size. */
  className?: string
}) {
  if (!brand.logo) {
    const { ink, ground } = wordmarkColours(brand)
    return (
      <div
        role="img"
        aria-label={`${brand.name} logo`}
        className="h-full w-full rounded-[inherit] [container-type:inline-size]"
        style={{ backgroundColor: ground, color: ink }}
      >
        <div className={`flex h-full w-full flex-col items-center justify-center gap-[4cqi] text-center ${className}`}>
          <PawPrint className="h-[16cqi] w-[16cqi] opacity-80" aria-hidden="true" />
          <span className="max-w-full font-[family-name:var(--font-display)] font-bold leading-[1.05] tracking-[-0.02em] [font-size:clamp(10px,13cqi,30px)] [overflow-wrap:anywhere]">
            {brand.name}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative h-full w-full ${className}`}>
      <Image
        src={brand.logo}
        alt={`${brand.name} logo`}
        fill
        sizes={sizes}
        className="object-contain"
      />
    </div>
  )
}
