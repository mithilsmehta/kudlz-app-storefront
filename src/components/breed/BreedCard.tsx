import Link from "next/link"
import BreedAvatar from "@/components/breed/BreedAvatar"
import type { BreedProfile } from "@/lib/breeds"
import styles from "@/components/products/ShopIndex.module.css"

const SECTION_WORD: Record<string, string> = {
  food: "Food", treats: "Treats", supplements: "Supplements",
  grooming: "Grooming", toys: "Toys", accessories: "Essentials", fashion: "Clothing",
}

export default function BreedCard({ breed }: { breed: BreedProfile }) {
  return (
    <Link href={"/shop-by-need/" + breed.slug} className={styles.breedCard}>
      <BreedAvatar breed={breed} sizes="96px" className={styles.avatar} />
      <span className={styles.size}>{breed.sizeClass}</span>
      <h3>{breed.name}</h3>
      <p className={styles.cardLine}>{breed.tagline}</p>
      <p className={styles.cardNote}>{breed.sections.map((section) => SECTION_WORD[section] ?? section).slice(0, 3).join(" · ")}</p>
    </Link>
  )
}
