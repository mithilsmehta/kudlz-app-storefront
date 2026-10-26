import type { Metadata } from "next"

import { getPrivacyPolicyPage, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How BNK NANOTECH (Kudlz) uses and protects the information you give us when you visit kudlz.pet or buy from us.",
  alternates: { canonical: "/privacy-policy" },
}

/**
 * Mirrors apps/strapi-cms/seed-data/legal-pages.json field-for-field, so the
 * page shows the real content — not a blank page — even when Strapi is
 * unreachable or the entry hasn't been created yet.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "1. Scope",
    body: "This Policy explains how BNK NANOTECH, operating KUDLZ, collects, uses, stores, shares and protects personal data through https://kudlz.pet/ and related customer interactions.",
    listItems: [],
  },
  {
    heading: "2. Applicable Data Protection Framework",
    body: "KUDLZ intends to comply with applicable Indian privacy and data-protection law, including the Digital Personal Data Protection Act, 2023 and applicable Rules/notifications. The Digital Personal Data Protection Rules, 2025 were notified on 13 November 2025 with phased commencement provisions; KUDLZ should map the final operational obligations and dates with legal counsel before publication.",
    listItems: [],
  },
  {
    heading: "3. Data We May Collect",
    listItems: [
      "Name, email, mobile number and account/profile information.",
      "Billing and delivery address and delivery instructions.",
      "Order, purchase, return, refund and transaction-reference information.",
      "Payment status and limited payment metadata; full card credentials may be handled by payment providers.",
      "Pet information voluntarily provided, such as name, species, breed, age, gender and weight.",
      "Customer-support messages, feedback and correspondence.",
      "Technical/usage information such as IP address, browser/device data, logs and approximate location inferred from technical information.",
      "Marketing preferences and cookie/similar-technology data.",
    ],
  },
  {
    heading: "4. Purposes",
    listItems: [
      "Account creation and management.",
      "Order fulfilment and delivery.",
      "Payments, refunds and fraud prevention.",
      "Customer support and grievance handling.",
      "Personalised shopping and pet-based recommendations where enabled.",
      "Transactional communications.",
      "Marketing where permitted and where required consent/lawful basis exists.",
      "Security, analytics, troubleshooting and improvement.",
      "Legal, tax, accounting and regulatory compliance.",
      "Providing requested pet-care services where offered.",
    ],
  },
  {
    heading: "5. Consent and Lawful Processing",
    body: "Where consent is required, KUDLZ will seek it clearly and provide an appropriate withdrawal mechanism. Withdrawal does not affect processing that is otherwise lawful or required but may affect optional features.",
    listItems: [],
  },
  {
    heading: "6. Children's Data",
    body: "The Website is intended for adults. KUDLZ does not knowingly seek children's personal data except as permitted by applicable law with required safeguards.",
    listItems: [],
  },
  {
    heading: "7. Sharing",
    listItems: [
      "Payment providers.",
      "Courier/logistics partners.",
      "Hosting, cloud, security, analytics and support providers.",
      "Marketing/communications providers where permitted.",
      "Professional advisers and auditors.",
      "Veterinary or other service providers when a requested service requires sharing.",
      "Authorities/courts where legally required or permitted.",
      "Business successors in restructuring, financing or sale transactions, subject to law.",
    ],
  },
  {
    heading: "8. Cross-Border Processing",
    body: "Some vendors may process data outside India. KUDLZ will apply safeguards and comply with applicable transfer requirements.",
    listItems: [],
  },
  {
    heading: "9. Retention",
    body: "KUDLZ will retain personal data only as reasonably necessary for stated purposes, legal obligations, accounting/tax requirements, dispute resolution, fraud prevention and other lawful purposes. Specific retention periods should be documented in an internal retention schedule.",
    listItems: [],
  },
  {
    heading: "10. Security",
    body: "KUDLZ will use reasonable technical and organizational measures appropriate to the risks, which may include access controls, authentication, encryption where appropriate, logging, backups and vendor controls. No online system is completely secure.",
    listItems: [],
  },
  {
    heading: "11. Rights and Choices",
    body: "Subject to applicable law, users may have rights relating to access, correction/update, deletion/erasure, consent withdrawal, grievance redressal and other statutory rights. Requests should be sent to grievance@kudlz.pet. Identity verification may be required.",
    listItems: [],
  },
  {
    heading: "12. Marketing",
    body: "Promotional communications may be opted out of through unsubscribe mechanisms or by contacting KUDLZ. Transactional messages may continue where necessary.",
    listItems: [],
  },
  {
    heading: "13. Cookies",
    body: "Cookies and similar technologies are described in the KUDLZ Cookie Policy.",
    listItems: [],
  },
  {
    heading: "14. Third Parties",
    body: "Third-party sites and services have their own privacy practices.",
    listItems: [],
  },
  {
    heading: "15. Changes",
    body: "KUDLZ may update this Policy for legal, technology or business changes and will post the revised effective date.",
    listItems: [],
  },
  {
    heading: "Contact and Legal Entity Details",
    body: "Legal entity: BNK NANOTECH\n\nBrand: KUDLZ\n\nRegistered office: 15, Evershine Millennium Paradise Sector 1, Thakur Village Road, Thakur Village, Kandivali, Mumbai, Maharashtra 400101\n\nCustomer support email: support@kudlz.pet\n\nGrievance Officer: Mahesh Tripathi, Founder\n\nGrievance email: grievance@kudlz.pet\n\nGSTIN: 27ABEFB4077F1ZI",
    listItems: [],
  },
]

export default async function PrivacyPolicyPage() {
  const page = await getPrivacyPolicyPage()
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Privacy Policy"}
      path="/privacy-policy"
      effectiveDate={page?.effectiveDate || "21 September 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
