import type { Metadata } from "next"

import { getGrievanceRedressalPage, getPageCopy, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Grievance Redressal Policy",
  description:
    "How to raise and escalate complaints about products, orders, payments, delivery, returns/refunds, Website functionality, content or privacy with KUDLZ.",
  alternates: { canonical: "/grievance-redressal" },
}

/**
 * Mirrors .scratch/seed-legal-pages.mjs field-for-field, so the page shows
 * the real content — not a blank page — even when Strapi is unreachable or
 * the entry hasn't been created yet.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "1. Purpose",
    body: "This Policy provides a transparent mechanism for complaints concerning products, orders, payments, delivery, returns/refunds, Website functionality, content, privacy, or other KUDLZ matters.",
    listItems: [],
  },
  {
    heading: "2. Grievance Officer",
    body: "Grievance Officer: Mahesh Tripathi\n\nDesignation: Founder\n\nEmail: grievance@kudlz.pet\n\nPostal address: 15, Evershine Millennium Paradise Sector 1, Thakur Village Road, Thakur Village, Kandivali, Mumbai, Maharashtra 400101",
    listItems: [],
  },
  {
    heading: "3. How to File",
    listItems: [
      "Contact Customer Support via support@kudlz.pet",
      "For unresolved/formal complaints, contact the Grievance Officer.",
      "Provide name, contact details, order/ticket number, complaint details, dates and supporting documents/photos where relevant.",
    ],
  },
  {
    heading: "4. Acknowledgement and Resolution",
    body: "KUDLZ will acknowledge and process grievances within timelines required by applicable law. The current workflow and statutory timelines should be confirmed against the Consumer Protection (E-Commerce) Rules, 2020, and subsequent amendments before publication.\n\nWhere investigation or third-party information is required, resolution may require additional time; material delays will be communicated where appropriate.",
    listItems: [],
  },
  {
    heading: "5. Consumer Rights",
    body: "Nothing in this Policy limits statutory consumer rights or remedies under Indian law.",
    listItems: [],
  },
  {
    heading: "6. Privacy/Data Complaints",
    body: "Privacy and data complaints may be sent to grievance@kudlz.pet. Identity verification may be required for data-rights requests.",
    listItems: [],
  },
  {
    heading: "7. Product Safety / Quality",
    body: "For suspected contamination, tampering, incorrect labeling, expiry or other safety concerns, stop using the product where appropriate, preserve packaging/batch details, and contact KUDLZ promptly. For urgent animal health concerns, seek veterinary care.",
    listItems: [],
  },
  {
    heading: "8. Escalation",
    body: "Users may request internal escalation. Nothing prevents a consumer from using statutory dispute resolution mechanisms available under applicable law.",
    listItems: [],
  },
  {
    heading: "9. Records",
    body: "KUDLZ will maintain appropriate grievance records and use complaint trends to improve service, subject to privacy and retention requirements.",
    listItems: [],
  },
  {
    heading: "10. Regulatory Basis",
    body: "The Consumer Protection (E-Commerce) Rules, 2020 apply to e-commerce entities and include grievance-redressal requirements. KUDLZ should confirm the current officer's details, display requirements, acknowledgement/resolution workflow and any amendments with legal counsel.",
    listItems: [],
  },
]

export default async function GrievanceRedressalPage() {
  const page = await getGrievanceRedressalPage()
  const t = await getPageCopy("legal")
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Grievance Redressal Policy"}
      breadcrumbLabel={t("legal.crumb-grievance-redressal", "Grievance Redressal")}
      path="/grievance-redressal"
      effectiveDate={page?.effectiveDate || "21 September 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
