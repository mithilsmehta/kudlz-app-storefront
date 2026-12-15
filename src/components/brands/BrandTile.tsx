"use client"

import Link from "next/link"
import Image from "next/image"
import type { Brand } from "@/lib/brands"
import type { BrandStats } from "@/lib/brandStats"
import BrandLogo from "@/components/brands/BrandLogo"
import { usePageCopy } from "@/lib/useSiteContent"
import styles from "@/components/products/ShopIndex.module.css"

export default function BrandTile({ brand, stats, image }: { brand: Brand; stats: BrandStats; image?: string }) {
  const t = usePageCopy("shop-by-brand")
  const dogs = t("shop-by-brand.dogs", "dogs")
  const cats = t("shop-by-brand.cats", "cats")
  const pets = stats.pets.length > 1 ? `${dogs} & ${cats}` : stats.pets[0] === "cat" ? cats : dogs
  return (
    <Link href={"/shop-by-brand/" + brand.slug} className={styles.brandCard}>
      <span className={styles.brandImage}>
        {/* The brand's own logo; a product packshot only for a brand without one. */}
        {image && !brand.logo ? (
          <Image src={image} alt="" fill sizes="(max-width: 600px) 90vw, 300px" unoptimized={image.startsWith("http")} />
        ) : (
          /* Every logo is fitted (never stretched) into the same box, so the wall reads evenly. */
          <div className="absolute inset-0 flex items-center justify-center"><div className="h-[62%] w-[70%]"><BrandLogo brand={brand} sizes="300px" /></div></div>
        )}
      </span>
      <h3>{brand.name}</h3>
      {brand.tagline && <p className={styles.cardLine}>{brand.tagline}</p>}
      {stats.count > 0 && <p className={styles.cardNote}>{t("shop-by-brand.for-pets", "For {pets}").replace("{pets}", pets)}</p>}
    </Link>
  )
}
