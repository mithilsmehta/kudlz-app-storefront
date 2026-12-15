import Link from "next/link"
import { getPageCopy } from "@/lib/strapi"
import BreedAvatar from "@/components/breed/BreedAvatar"
import type { BreedProfile } from "@/lib/breeds"
import styles from "@/components/products/ShopIndex.module.css"

const SECTION_WORD: Record<string, string> = {
  food: "Food", treats: "Treats", supplements: "Supplements",
  grooming: "Grooming", toys: "Toys", accessories: "Essentials", fashion: "Clothing",
}

export default async function BreedCard({ breed }: { breed: BreedProfile }) {
  const t = await getPageCopy("shop-by-need")
  return (
    <Link href={"/shop-by-need/" + breed.slug} className={styles.breedCard}>
      <BreedAvatar breed={breed} sizes="96px" className={styles.avatar} />
      <span className={styles.size}>{t(`shop-by-need.size.${breed.sizeClass}`, breed.sizeClass)}</span>
      <h3>{breed.name}</h3>
      <p className={styles.cardLine}>{breed.tagline}</p>
      <p className={styles.cardNote}>{breed.sections.map((section) => t(`shop-by-need.section.${section}`, SECTION_WORD[section] ?? section)).slice(0, 3).join(" · ")}</p>
    </Link>
  )
}
