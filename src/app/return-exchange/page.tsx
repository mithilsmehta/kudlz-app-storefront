import type { Metadata } from "next"

import { getPageCopy, getReturnExchangePolicyPage, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Return & Exchange Policy",
  description: "KUDLZ's exchange and store-credit policy for damaged or defective products: eligibility, how to start a request, and timelines.",
  alternates: { canonical: "/return-exchange" },
}

/**
 * Mirrors apps/strapi-cms/seed-data/legal-pages.json field-for-field, so the
 * page shows the real content — not a blank page — even when Strapi is
 * unreachable or the entry hasn't been created yet.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "Return & Exchange Policy",
    body: "At kudlz.pet, we value your satisfaction and strive to ensure a smooth shopping experience.\n\nPlease note that we do not offer cash refunds. We only provide an exchange or Kudlz Wallet credit if your product is damaged or defective when it arrives.",
    listItems: [],
  },
  {
    heading: "1. Eligibility for Exchange",
    body: "You can request an exchange only if:",
    listItems: [
      "The item has a manufacturing defect or was damaged during shipping (transit damage).",
      "The item is unused, unopened, has all original tags, and is in its original packaging.",
      "You have a valid receipt or proof of purchase.",
    ],
    closingText: "Important: Products that are used, altered, or missing original tags/packaging will not be eligible for exchange.",
  },
  {
    heading: "2. How to Start an Exchange",
    body: "To request an exchange:",
    listItems: [
      "Contact us within 24 hours of receiving the product at support@kudlz.pet.",
      "Include your Order ID and clear photos of the damaged or defective product/package in your email.",
      "Our support team will review your request and confirm the next steps.",
    ],
  },
  {
    heading: "3. Exchange Process",
    listItems: [
      "Once your exchange is approved, we will arrange a free pickup of the product.",
      "Please ensure the product is unused, with all original tags and packaging intact.",
      "Keep the pickup slip for tracking your return.",
      "After we receive and inspect the product (quality check), we will issue a replacement/exchange for the same item, or Kudlz Wallet credit if the replacement is unavailable.",
    ],
    closingText: "Kudlz Wallet Processing: Kudlz Wallet credit will be processed within 5–7 business days.",
  },
  {
    heading: "4. Important Notes",
    listItems: [
      "If the replacement product is out of stock, you will receive Kudlz Wallet credit and will be notified when the item becomes available again.",
      "Always inspect your order immediately upon delivery. If the item is defective, damaged, or incorrect, contact us within 24 hours at support@kudlz.pet so we can resolve the issue promptly.",
      "Items not reported within the 24-hour window will not be eligible for exchange or Kudlz Wallet credit.",
    ],
  },
  {
    heading: "5. Contact Us",
    body: "For any queries related to exchanges or Kudlz Wallet credit, reach out to us:",
    listItems: [
      "Email: support@kudlz.pet",
      "Website: https://kudlz.pet",
    ],
  },
]

export default async function ReturnsRefundsPage() {
  const page = await getReturnExchangePolicyPage()
  const t = await getPageCopy("legal")
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Return & Exchange Policy"}
      breadcrumbLabel={t("legal.crumb-return-exchange", "Return & Exchange")}
      path="/return-exchange"
      effectiveDate={page?.effectiveDate || "1 October 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
