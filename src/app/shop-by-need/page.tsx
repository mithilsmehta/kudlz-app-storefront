import type { Metadata } from "next"
import Link from "next/link"
import { getShopByBreedPage } from "@/lib/strapi"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import BreedCard from "@/components/breed/BreedCard"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import styles from "@/components/products/ShopIndex.module.css"

export const metadata: Metadata = {
  title: "Shop by Need",
  description: "Pick your dog or cat breed and see what it means for the shelf.",
  alternates: { canonical: "/shop-by-need" },
}

const SPECIES = [
  { key: "dog" as const, anchor: "dogs", heading: "Dog breeds", blurb: "Build, coat and appetite differ hugely across breeds." },
  { key: "cat" as const, anchor: "cats", heading: "Cat breeds", blurb: "Coat length and indoor life drive most of what a cat needs." },
]

export default async function ShopByBreedIndexPage() {
  const page = await getShopByBreedPage()
  const groups = SPECIES.map((species) => ({
    ...species,
    breeds: page.breeds.filter((breed) => breed.species === species.key),
  })).filter((group) => group.breeds.length > 0)
  const total = groups.reduce((count, group) => count + group.breeds.length, 0)

  return (
    <div className={styles.page}>
      <JsonLd data={[
        breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Shop by Need", path: "/shop-by-need" }]),
        ...(page.faqs.length ? [faqPageSchema(page.faqs.map((faq) => ({ question: faq.question, answerHtml: faq.answer })))] : []),
      ]} />
      <div className={styles.wrap}>
        <header className={styles.header}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shop by Need" }]} />
          <p className={styles.kick}>Shop by need</p>
          <h1 className={styles.title}>Shop by need</h1>
          <p className={styles.intro}>Every breed has its own little quirks, from coats that tangle to noses that lead the way. Choose yours to find products suited to their everyday needs.</p>
          <div className={styles.jump}>
            {groups.map((group) => (
              <a key={group.key} href={"#" + group.anchor} className={styles.chip}>
                Shop {group.anchor}<span className={styles.countBadge}>{group.breeds.length}</span>
              </a>
            ))}
          </div>
        </header>

        {groups.map((group, index) => (
          <section key={group.key} id={group.anchor} className={styles.group} aria-labelledby={group.anchor + "-heading"}>
            <div className={styles.groupHeading}>
              <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h2 id={group.anchor + "-heading"}>{group.heading}</h2>
                <p>{group.breeds.length} breeds · {group.blurb}</p>
              </div>
            </div>
            <div className={styles.breedGrid}>
              {group.breeds.map((breed) => <BreedCard key={breed.slug} breed={breed} />)}
            </div>
          </section>
        ))}

        <section className={styles.note} aria-labelledby="missing-breed-heading">
          <div>
            <h2 id="missing-breed-heading">Don&apos;t see your breed?</h2>
            <p>Most products aren&apos;t breed-specific. They&apos;re matched to size, life stage and coat type. {total} breeds have their own page so far; for everything else, filter the full catalogue by those instead.</p>
          </div>
          <div className={styles.actions}>
            <Link href="/products" className={styles.button}>Browse all products</Link>
            <Link href="/onboarding" className={styles.secondary}>Tell us about your pet</Link>
          </div>
        </section>
        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
