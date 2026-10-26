import Link from "next/link"
import Image from "next/image"
import type { Brand } from "@/lib/brands"
import type { BrandStats } from "@/lib/brandStats"
import BrandLogo from "@/components/brands/BrandLogo"
import styles from "@/components/products/ShopIndex.module.css"

export default function BrandTile({ brand, stats, image }: { brand: Brand; stats: BrandStats; image?: string }) {
  const pets = stats.pets.length > 1 ? "dogs & cats" : stats.pets[0] === "cat" ? "cats" : "dogs"
  return (
    <Link href={"/shop-by-brand/" + brand.slug} className={styles.brandCard}>
      <span className={styles.brandImage}>
        {image ? (
          <Image src={image} alt="" fill sizes="(max-width: 600px) 90vw, 300px" unoptimized={image.startsWith("http")} />
        ) : (
          <div className="absolute inset-4"><BrandLogo brand={brand} sizes="300px" className="p-4" /></div>
        )}
      </span>
      <h3>{brand.name}</h3>
      {brand.tagline && <p className={styles.cardLine}>{brand.tagline}</p>}
      {stats.count > 0 && <p className={styles.cardNote}>{stats.count} {stats.count === 1 ? "product" : "products"} for {pets}</p>}
    </Link>
  )
}
