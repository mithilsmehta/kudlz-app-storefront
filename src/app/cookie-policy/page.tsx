import type { Metadata } from "next"

import { getCookiePolicyPage, type StrapiLegalSection } from "@/lib/strapi"
import { LegalPageLayout, LegalSections } from "@/components/legal/LegalPageLayout"

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How KUDLZ uses cookies and similar technologies, the categories in use, and how to manage your cookie preferences.",
  alternates: { canonical: "/cookie-policy" },
}

/**
 * Mirrors the live Strapi content field-for-field, so the page shows the
 * real content — not a blank page — even when Strapi is unreachable or the
 * entry hasn't been created yet. Keep in sync by hand when Strapi content
 * changes.
 */
const FALLBACK_SECTIONS: StrapiLegalSection[] = [
  {
    heading: "1. What Are Cookies?",
    body: "Cookies and similar technologies may be stored on or accessed from a device to support website operation, preferences, analytics and other functions.",
    listItems: [],
  },
  {
    heading: "2. Uses",
    listItems: [
      "Essential operation: login, cart, checkout and security.",
      "Preferences: settings and choices.",
      "Analytics: traffic and performance measurement.",
      "Personalization: improving discovery and remembering preferences where enabled.",
      "Marketing: campaign measurement/advertising where permitted.",
      "Fraud and security.",
    ],
  },
  {
    heading: "3. Cookie Categories",
    body: "Strictly necessary cookies support core functions. Preference, analytics, and marketing technologies may be subject to consent requirements.",
    listItems: [],
  },
  {
    heading: "4. Live Cookie Inventory",
    body: "The final cookie inventory must be generated from the production website before publication. KUDLZ should document cookie name, provider, purpose, duration, first/third-party status, domain, data transfers and consent category. This Policy is a framework and does not assert that every category is currently active.",
    listItems: [],
  },
  {
    heading: "5. Consent",
    body: "Where required, KUDLZ should provide a consent banner/preferences center allowing users to accept, reject or manage non-essential categories and later change or withdraw choices.",
    listItems: [],
  },
  {
    heading: "6. Browser Controls",
    body: "Browsers generally permit cookies to be blocked or deleted. Blocking essential cookies may impair cart, checkout or account functionality.",
    listItems: [],
  },
  {
    heading: "7. Third Parties",
    body: "Third-party services integrated into KUDLZ may set cookies or similar technologies subject to their policies.",
    listItems: [],
  },
  {
    heading: "8. Changes",
    body: "KUDLZ may update this Policy as technologies or legal requirements change.",
    listItems: [],
  },
  {
    heading: "Contact and Legal Entity Details",
    body: "Legal entity: BNK NANOTECH\n\nBrand: KUDLZ\n\nRegistered office: 15, Evershine Millennium Paradise Sector 1, Thakur Village Road, Thakur Village, Kandivali, Mumbai, Maharashtra 400101\n\nCustomer support email: support@kudlz.pet\n\nGrievance Officer: Mahesh Tripathi, Founder\n\nGrievance email: grievance@kudlz.pet\n\nGSTIN: 27ABEFB4077F1ZI",
    listItems: [],
  },
]

export default async function CookiePolicyPage() {
  const page = await getCookiePolicyPage()
  const sections = page?.sections?.length ? page.sections : FALLBACK_SECTIONS

  return (
    <LegalPageLayout
      title={page?.pageTitle || "Cookie Policy"}
      path="/cookie-policy"
      effectiveDate={page?.effectiveDate || "21 September 2026"}
    >
      <LegalSections sections={sections} />
    </LegalPageLayout>
  )
}
