import type { Metadata } from "next"

import { getShippingPolicyPage, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "How KUDLZ ships orders across India: delivery timelines, shipping cost and who to contact for help.",
  alternates: { canonical: "/shipping-policy" },
}

/**
 * Mirrors apps/strapi-cms/seed-data/legal-pages.json field-for-field, so the
 * page shows the real content — not a blank page — even when Strapi is
 * unreachable or the entry hasn't been created yet.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "1. Shipping Policy",
    body: "Kudlz ships orders only within India and uses registered courier companies for delivery.",
    listItems: [],
  },
  {
    heading: "2. Delivery Time",
    listItems: [
      "You can expect your order to arrive within 5–7 business days after it is shipped.",
      "The delivery date may also be the date agreed upon when you confirmed your order.",
      "All orders will be delivered to the registered address of the buyer.",
    ],
  },
  {
    heading: "3. Shipping Cost",
    body: "Shipping is free on all orders.",
    listItems: [],
  },
  {
    heading: "4. Contact Us",
    body: "For questions or assistance regarding shipping and delivery, please contact Kudlz at:",
    listItems: [
      "Brand: Kudlz",
      "Website: https://kudlz.pet",
      "Email: support@kudlz.pet",
    ],
  },
]

export default async function ShippingPolicyPage() {
  const page = await getShippingPolicyPage()
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Shipping Policy"}
      path="/shipping-policy"
      effectiveDate={page?.effectiveDate || "1 October 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
