import type { Metadata } from "next"
import Link from "next/link"
import { getCategorySeo, getShopByBreedPage, getPageCopy } from "@/lib/strapi"
import { strapiSeoOverrides } from "@/lib/seoMetadata"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import BreedCard from "@/components/breed/BreedCard"
import NeedPetPicks from "@/components/recommendations/NeedPetPicks"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import styles from "@/components/products/ShopIndex.module.css"

// Strapi: Category SEO "shop-by-need".
export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getCategorySeo("shop-by-need"))?.seo
  return {
    title: "Shop by Need",
    description: "Pick your dog or cat breed and see what it means for the shelf.",
    alternates: { canonical: "/shop-by-need" },
    ...strapiSeoOverrides(seo),
  }
}

const SPECIES = [
  { key: "dog" as const, anchor: "dogs", heading: "Dog breeds", blurb: "Build, coat and appetite differ hugely across breeds." },
  { key: "cat" as const, anchor: "cats", heading: "Cat breeds", blurb: "Coat length and indoor life drive most of what a cat needs." },
]
const MISSING_TEXT =
  "Most products aren't breed-specific. They're matched to size, life stage and coat type. {count} breeds have their own page so far; for everything else, filter the full catalogue by those instead."

export default async function ShopByBreedIndexPage() {
  const t = await getPageCopy("shop-by-need")
  const page = await getShopByBreedPage()
  // Strapi wins field by field; the built-in text above fills whatever is left empty.
  const groups = SPECIES.map((species) => ({
    ...species,
    heading: (species.key === "dog" ? page.dogSectionHeading : page.catSectionHeading) || species.heading,
    blurb: (species.key === "dog" ? page.dogSectionBlurb : page.catSectionBlurb) || species.blurb,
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
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: t("shop-by-need.crumb", "Shop by Need") }]} />
          <p className={styles.kick}>{page.kicker || "By breed, age and health"}</p>
          <h1 className={styles.title}>{page.pageTitle || "Shop by need"}</h1>
          <p className={styles.intro}>{page.pageIntro}</p>
          <div className={styles.jump}>
            {groups.map((group) => (
              <a key={group.key} href={"#" + group.anchor} className={styles.chip}>
                {group.key === "dog" ? t("shop-by-need.dog-products", "Dog products") : t("shop-by-need.cat-products", "Cat products")}<span className={styles.countBadge}>{group.breeds.length}</span>
              </a>
            ))}
          </div>
        </header>

        {/* Picks for the registered pet (e.g. a Shih Tzu named Choco); nothing when there is no pet. */}
        <NeedPetPicks />

        {groups.map((group) => (
          <section key={group.key} id={group.anchor} className={styles.group} aria-labelledby={group.anchor + "-heading"}>
            <div className={styles.groupHeading}>
              <div>
                <h2 id={group.anchor + "-heading"}>{group.heading}</h2>
                <p>{t("shop-by-need.n-breeds", "{n} breeds").replace("{n}", String(group.breeds.length))} · {group.blurb}</p>
              </div>
            </div>
            <div className={styles.breedGrid}>
              {group.breeds.map((breed) => <BreedCard key={breed.slug} breed={breed} />)}
            </div>
          </section>
        ))}

        <section className={styles.note} aria-labelledby="missing-breed-heading">
          <div>
            <h2 id="missing-breed-heading">{page.missingBreedHeading || "Don’t see your breed?"}</h2>
            <p>{(page.missingBreedText || MISSING_TEXT).replace("{count}", String(total))}</p>
          </div>
          <div className={styles.actions}>
            <Link href="/products" className={styles.button}>{t("shop-by-need.browse-all-products", "Browse all products")}</Link>
            <Link href="/onboarding" className={styles.secondary}>{t("shop-by-need.tell-us-about-your-pet", "Tell us about your pet")}</Link>
          </div>
        </section>
        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
