import type { Metadata } from "next"
import Link from "next/link"

import FaqSection from "@/components/seo/FaqSection"
import JsonLd from "@/components/seo/JsonLd"
import { ChevronRight } from "@/components/icons"
import { EmailLink } from "@/lib/emailLinks"
import { FAQ_CATEGORIES, FAQ_INTRO, type FaqCategory } from "@/lib/faqContent"
import { localize } from "@/lib/pageText"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import { getCategorySeo, getFaqs, getPageCopy } from "@/lib/strapi"
import { strapiSeoOverrides } from "@/lib/seoMetadata"

// Strapi: Category SEO "faq".
export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getCategorySeo("faq"))?.seo
  return {
    title: "FAQs",
    description:
      "Answers about Kudlz: shopping for dogs and cats, orders and delivery, payments, returns and refunds, offers, subscriptions, rewards and pet care.",
    alternates: { canonical: "/faq" },
    ...strapiSeoOverrides(seo),
  }
}

/** "[text](/url)" to "text", for the structured data, which is plain text. */
const plain = (answer: string) => answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/**
 * The FAQ collection in Strapi, grouped by its Category field. Groups follow the
 * order of the built-in set; a category Strapi has that the built-in set does not
 * is shown last under a title made from its value.
 */
function groupFaqs(rows: Awaited<ReturnType<typeof getFaqs>>, titles: { key: string; title: string }[]): FaqCategory[] {
  const known = new Map(titles.map((c) => [c.key, c.title]))
  const order = [...known.keys()]
  for (const r of rows) if (!order.includes(r.category)) order.push(r.category)

  return order
    .map((key) => ({
      key,
      title: known.get(key) ?? key.replace(/_/g, " ").replace(/w/g, (ch) => ch.toUpperCase()),
      faqs: rows.filter((r) => r.category === key).map((r) => ({ question: r.question, answer: r.answer })),
    }))
    .filter((c) => c.faqs.length)
}

export default async function FaqPage() {
  const t = await getPageCopy("faq")
  const rows = await getFaqs()

  // Strapi wins once it has questions; the built-in set covers an empty or unreachable CMS.
  const titles = localize(FAQ_CATEGORIES.map(({ key, title }) => ({ key, title })), t, null, "faq.categories")
  const categories = rows.length ? groupFaqs(rows, titles) : FAQ_CATEGORIES
  const title = t("faq.frequently-asked-questions", "Frequently Asked Questions")
  const intro = t("faq.intro", FAQ_INTRO)

  return (
    <div className="kudlz-paper text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "FAQs", path: "/faq" },
          ]),
          faqPageSchema(
            categories.flatMap((c) => c.faqs.map((f) => ({ question: f.question, answerHtml: plain(f.answer) })))
          ),
        ]}
      />

      <section className="page-intro border-b border-[#e6e7ef]">
        <div className="kudlz-container py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-[12px] text-[#7e7fab]">
            <Link href="/" className="inline-block py-1 transition-colors hover:text-kudlz-primary">
              {t("faq.home", "Home")}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-[#3c3e81]">{t("faq.faqs", "FAQs")}</span>
          </nav>

          <h1 className="kudlz-heading text-[34px] leading-[1.08] sm:text-[42px]">{title}</h1>
          {intro && <p className="mt-3 max-w-[620px] text-[16px] leading-7 text-[#5e5f97]">{intro}</p>}

          <nav aria-label={t("faq.faq-topics", "FAQ topics")} className="mt-6 flex flex-wrap gap-2">
            {categories.map((c) => (
              <a
                key={c.title}
                href={`#${slug(c.title)}`}
                className="rounded-full border border-[#dfdfea] bg-white px-3.5 py-1.5 text-[13.5px] font-semibold text-kudlz-primary transition-colors hover:bg-[#f2f3f8]"
              >
                {c.title}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {categories.map((c) => (
        <FaqSection key={c.title} id={slug(c.title)} title={c.title} faqs={c.faqs} headingLevel="h2" />
      ))}

      <section className="kudlz-container pb-14 pt-4">
        <div className="rounded-2xl border border-[#f2f3f8] bg-white p-6 text-center">
          <h2 className="kudlz-heading text-[20px]">{t("faq.still-need-help", "Still need help?")}</h2>
          <p className="mt-2 text-[15px] leading-7 text-[#5e5f97]">
            {t("faq.write-to", "Write to")} <EmailLink email={t("faq.support-email", "support@kudlz.pet")} /> {t("faq.or-visit", "or visit our")}{" "}
            <Link href="/contact" className="font-semibold text-kudlz-primary hover:underline">
              {t("faq.contact-page", "Contact page")}
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  )
}
