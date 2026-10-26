import type { Metadata } from "next"

import { getDisclaimerPage, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "Disclaimers covering product information, veterinary/health content, recommendations, availability and third-party links on the KUDLZ website.",
  alternates: { canonical: "/disclaimer" },
}

/**
 * Mirrors .scratch/seed-legal-pages.mjs field-for-field, so the page shows
 * the real content — not a blank page — even when Strapi is unreachable or
 * the entry hasn't been created yet.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "1. General",
    body: "Website information is provided for general informational, shopping and pet-care purposes. KUDLZ aims for accuracy but cannot guarantee that every product detail, price, availability or Website feature will always be complete, current or error-free.",
    listItems: [],
  },
  {
    heading: "2. Pet Food and Products",
    body: "Products are supplied/manufactured by third parties and may have specific ingredients, feeding directions, warnings and storage requirements. Customers should read labels and manufacturer information before use.\n\nKUDLZ does not guarantee that a particular product will produce a particular result for an individual pet. Suitability can depend on species, breed, age, weight, allergies, health status, medications and other factors.",
    listItems: [],
  },
  {
    heading: "3. Veterinary / Health Information",
    body: "Health, nutrition and veterinary information does not replace examination, diagnosis or treatment by a qualified veterinarian. For illness, injury, pain, breathing difficulty, poisoning or other emergency symptoms, seek immediate professional veterinary care.\n\nWhere KUDLZ facilitates independent veterinary or pet-care services, the relevant professional remains responsible for professional advice and care within their lawful scope.",
    listItems: [],
  },
  {
    heading: "4. Recommendations",
    body: "Search results, recommendations, breed-based suggestions and personalised shopping features assist product discovery and are not veterinary diagnosis or prescriptions.",
    listItems: [],
  },
  {
    heading: "5. Third-Party Brands and Services",
    body: "KUDLZ may sell third-party products and facilitate third-party services. Trademarks belong to their respective owners.",
    listItems: [],
  },
  {
    heading: "6. Availability and Delivery",
    body: "Availability and delivery estimates can change and may be affected by logistics providers, weather, holidays and other events outside reasonable control.",
    listItems: [],
  },
  {
    heading: "7. Errors",
    body: "Website content may contain typographical, pricing, image, availability or technical errors. KUDLZ may correct errors and take appropriate action consistent with applicable consumer law.",
    listItems: [],
  },
  {
    heading: "8. External Links",
    body: "External links are provided for convenience. KUDLZ does not control third-party websites and is not responsible for their content, security or privacy practices.",
    listItems: [],
  },
  {
    heading: "9. Statutory Rights",
    body: "Nothing in this Disclaimer excludes or limits consumer rights, warranties, liabilities or remedies that cannot lawfully be excluded.",
    listItems: [],
  },
  {
    heading: "10. Changes",
    body: "KUDLZ may update this Disclaimer as products, services or laws change.",
    listItems: [],
  },
  {
    heading: "Contact and Legal Entity Details",
    body: "Legal entity: BNK NANOTECH\n\nBrand: KUDLZ\n\nRegistered office: 15, Evershine Millennium Paradise Sector 1, Thakur Village Road, Thakur Village, Kandivali, Mumbai, Maharashtra 400101\n\nCustomer support email: support@kudlz.pet\n\nGrievance Officer: Mahesh Tripathi, Founder\n\nGrievance email: grievance@kudlz.pet\n\nGSTIN: 27ABEFB4077F1ZI",
    listItems: [],
  },
]

export default async function DisclaimerPage() {
  const page = await getDisclaimerPage()
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Disclaimer"}
      path="/disclaimer"
      effectiveDate={page?.effectiveDate || "21 September 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
