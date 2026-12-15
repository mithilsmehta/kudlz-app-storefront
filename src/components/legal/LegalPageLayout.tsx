import type { ReactNode } from "react"
import Link from "next/link"

import { ChevronRight } from "@/components/icons"
import JsonLd from "@/components/seo/JsonLd"
import { breadcrumbListSchema } from "@/lib/seo/schema"
import { linkifyEmails } from "@/lib/emailLinks"
import { getPageCopy } from "@/lib/strapi"

/**
 * Shared shell for the plain-prose legal/informational pages (Terms, Privacy,
 * Cookie Policy, Disclaimer, Grievance Redressal). Mirrors the hero + breadcrumb
 * + `.kudlz-container` pattern every other storefront page uses, but without a
 * hero image — these are text documents, not marketing sections.
 */
export async function LegalPageLayout({
  title,
  breadcrumbLabel,
  path,
  effectiveDate,
  children,
}: {
  title: string
  breadcrumbLabel?: string
  path: string
  effectiveDate?: string
  children: ReactNode
}) {
  const crumb = breadcrumbLabel ?? title
  const t = await getPageCopy("legal")

  return (
    <div className="kudlz-paper text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: crumb, path },
          ]),
        ]}
      />

      <section className="policy-hero border-b border-[#e6e7ef] bg-kudlz-bg">
        <div className="kudlz-container py-7 md:py-10">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-[12px] text-[#7e7fab]">
            <Link href="/" className="inline-block py-1 transition-colors hover:text-kudlz-primary">
              {t("legal.home", "Home")}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-[#3c3e81]">{crumb}</span>
          </nav>

          <p className="page-eyebrow">{t("legal.the-details-clearly-explained", "The details, clearly explained")}</p>

          <h1 className="kudlz-heading mt-2 max-w-[720px] text-[30px] leading-[1.1] sm:text-[36px] md:text-[40px]">
            {title}
          </h1>

          {effectiveDate && <p className="mt-2 text-[13px] text-[#7e7fab]">{t("legal.effective-date", "Effective date:")} {effectiveDate}</p>}
        </div>
      </section>

      <div className="kudlz-container py-8 md:py-12">
        <div className="policy-body">{children}</div>
      </div>
    </div>
  )
}

export function LegalSection({
  heading,
  id,
  children,
}: {
  heading: string
  id?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="policy-section mt-10 first:mt-0">
      <h2 className="font-display text-[19px] font-semibold tracking-[-0.01em] text-kudlz-primary md:text-[21px]">
        {heading}
      </h2>
      <div className="mt-2.5 space-y-3 text-[15px] leading-7 text-[#444586] md:text-[16px]">
        {children}
      </div>
    </section>
  )
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-[#b6b7d0]">
      {items.map((item, i) => (
        <li key={i}>{typeof item === "string" ? linkifyEmails(item) : item}</li>
      ))}
    </ul>
  )
}

/** Splits body text on blank lines into one <p> per paragraph — matches the CMS's "blank line = new paragraph" convention. */
export function LegalParagraphs({ text }: { text?: string }) {
  if (!text) return null
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((para, i) => (
          <p key={i}>{linkifyEmails(para)}</p>
        ))}
    </>
  )
}

export interface LegalSectionData {
  heading: string
  body?: string
  listItems: string[]
  closingText?: string
}

/**
 * Renders a CMS-driven Legal Section entry (heading, paragraphs, optional
 * list) exactly as LegalSection/LegalList/LegalParagraphs would by hand — the
 * three legal pages map their `sections` array through this instead of
 * hand-writing JSX per section.
 */
export async function LegalSections({ sections }: { sections: LegalSectionData[] }) {
  const t = await getPageCopy("legal")
  const sectionId = (heading: string, index: number) => `policy-${index + 1}-${heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`
  return (
    <div className="policy-layout">
      <nav className="policy-toc" aria-label={t("legal.on-this-page", "On this page")}>
        <p>{t("legal.on-this-page", "On this page")}</p>
        <ol>{sections.map((section, index) => <li key={index}><a href={`#${sectionId(section.heading, index)}`}>{section.heading}</a></li>)}</ol>
      </nav>
      <div className="policy-content">
        {sections.map((section, i) => (
          <LegalSection key={`${section.heading}-${i}`} id={sectionId(section.heading, i)} heading={section.heading}>
            <LegalParagraphs text={section.body} />
            {section.listItems.length > 0 && <LegalList items={section.listItems} />}
            <LegalParagraphs text={section.closingText} />
          </LegalSection>
        ))}
      </div>
    </div>
  )
}

/**
 * A field the source document left as [BRACKETED] for CA/legal review — kept
 * visible rather than invented, per the document's own "replace before
 * publishing" instruction. Styled distinctly so it reads as pending, not as a
 * real value.
 */
export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <span className="rounded bg-[#f2f3f8] px-1.5 py-0.5 text-[14px] font-medium text-[#68699d]">
      [{children}]
    </span>
  )
}

export interface LegalEntityData {
  legalEntityName?: string
  registeredOffice?: string
  grievanceOfficerName?: string
  grievanceEmail?: string
  gstin?: string
  registrationNumber?: string
  brandName?: string
  supportEmail?: string
  supportPhone?: string
}

/**
 * The "Contact and Legal Entity Details" block repeated at the foot of Terms,
 * Privacy and Cookie Policy. Edited once on Store (Legal Entity Details) so
 * all three pages stay in sync — any field Store hasn't filled in yet shows
 * as a Placeholder pending the legal entity's real details, same as the
 * first-draft document did.
 */
export async function LegalEntityDetails({ data }: { data?: LegalEntityData }) {
  const t = await getPageCopy("legal")
  return (
    <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 rounded-2xl border border-kudlz-border bg-white p-5 text-[14.5px] leading-6 text-[#444586] sm:grid-cols-2 md:p-6">
      <Field label={t("legal.legal-entity", "Legal entity")}>
        {data?.legalEntityName || <Placeholder>{t("legal.legal-entity-name", "LEGAL ENTITY NAME")}</Placeholder>}
      </Field>
      <Field label={t("legal.brand", "Brand")}>{data?.brandName || t("legal.brand-name", "KUDLZ")}</Field>
      <Field label={t("legal.registered-office", "Registered office")} full>
        {data?.registeredOffice || <Placeholder>{t("legal.full-registered-address", "FULL REGISTERED ADDRESS")}</Placeholder>}
      </Field>
      <Field label={t("legal.customer-support-email", "Customer support email")}>
        {data?.supportEmail || t("legal.support-email", "hello@kudlzpetstore.in")}
      </Field>
      <Field label={t("legal.customer-support-phone-whatsapp", "Customer support phone/WhatsApp")}>
        {data?.supportPhone || <Placeholder>{t("legal.phone-number", "PHONE NUMBER")}</Placeholder>}
      </Field>
      <Field label={t("legal.grievance-officer", "Grievance Officer")}>
        {data?.grievanceOfficerName || <Placeholder>{t("legal.name-designation", "NAME, DESIGNATION")}</Placeholder>}
      </Field>
      <Field label={t("legal.grievance-email-2", "Grievance email")}>
        {data?.grievanceEmail || <Placeholder>{t("legal.grievance-email", "GRIEVANCE EMAIL")}</Placeholder>}
      </Field>
      <Field label={t("legal.gstin", "GSTIN")}>{data?.gstin || <Placeholder>{t("legal.gstin", "GSTIN")}</Placeholder>}</Field>
      <Field label={t("legal.cin-llpin-registration-no-if-applicable", "CIN/LLPIN/Registration No., if applicable")}>
        {data?.registrationNumber || <Placeholder>{t("legal.number", "NUMBER")}</Placeholder>}
      </Field>
    </dl>
  )
}

function Field({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <dt className="font-semibold text-kudlz-primary">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}
