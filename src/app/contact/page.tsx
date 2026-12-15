"use client"

/**
 * ============================================================
 * KUDLZ — CONTACT US
 * ============================================================
 *
 * Copy comes from Strapi's contact-page singleType, but only when that entry
 * is tagged for this brand (see `belongsToThisStore` in lib/strapi.ts) — the
 * single row is shared with CHARWAHA, so an untagged entry falls through to
 * FALLBACK_CONTACT below rather than showing the other brand's support desk.
 *
 * Contact channels are read from the Store entry instead of the contact page,
 * because Store is per-brand and is already what the footer uses; the two would
 * otherwise drift and show different numbers on the same site. Every channel is
 * conditional: KUDLZ currently publishes an email only, so the phone and
 * WhatsApp tiles stay hidden until those fields are filled in Strapi Admin.
 *
 * The form posts to the backend's POST /store/grievances, which emails the
 * message to the support inbox (CONTACT_ALERT_EMAIL, support@kudlz.pet) and
 * sends the customer an acknowledgement. The thank-you only shows once the
 * backend has accepted it; a failed send shows an error and keeps what the
 * customer typed so they can try again.
 */

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import { useSiteContent } from "@/components/SiteContentProvider"
import { getContactPage, type StrapiContactPage } from "@/lib/strapi"
import { sendContactMessage } from "@/lib/api"
import { EmailLink, gmailComposeUrl } from "@/lib/emailLinks"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import {
  CheckCircle,
  ChevronRight,
  Clock,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Send,
  Settings,
  Shield,
} from "@/components/icons"
import { usePageCopy } from "@/lib/useSiteContent"
import { localize } from "@/lib/pageText"

/**
 * Keeps /contact readable when Strapi is unreachable or its entry belongs to
 * the other brand — the same reasoning as FALLBACK_ABOUT on /about-us and
 * FALLBACK_FOUNDERS on /our-founders. A contact page that renders blank reads
 * as a broken deployment, which is worse than generic copy.
 */
const FALLBACK_CONTACT: StrapiContactPage = {
  title: "Contact Us",
  description:
    "Whether you have a question about an order, product, delivery, return or refund, the KUDLZ team is here to help.",
  formHeading: "Send us a message",
  formIntro: "Tell us what you need and we'll reply within one working day.",
  serviceHeading: "Talk to us directly",
  serviceSubtitle:
    "Prefer not to fill a form? Reach us on the channel that suits you best.",
  // Restates the policy pages only; change them together.
  faqs: [
    {
      question: "Can I return a product?",
      answer:
        "We do not offer cash refunds. If an item arrives damaged, defective or incorrect, contact us within 24 hours of delivery at support@kudlz.pet for an exchange or Kudlz Wallet credit. See the [Return & Exchange Policy](/return-exchange).",
    },
    {
      question: "How long does delivery take?",
      answer:
        "Orders ship within India by registered courier. See the [Shipping Policy](/shipping-policy) for delivery timelines.",
    },
    {
      question: "How do I contact support?",
      answer:
        "Use the form on this page or email support@kudlz.pet. For an existing order, you can also [raise a support ticket](/support) or file a [grievance](/grievance-redressal).",
    },
  ],
}

/**
 * Topics exist so the enquiry arrives pre-labelled rather than as an
 * undifferentiated "How can we help?" — support can route it without a reply
 * round-trip asking what it is about.
 */
const TOPICS = [
  "Order or delivery",
  "Product question",
  "Returns or refund",
  "Nutrition advice",
  "Partnership enquiry",
  "Something else",
]

/**
 * Deflects the questions that already have a page, before they become email.
 * Every href points at a route that exists today — a support section that sends
 * people to a 404 costs more goodwill than it saves.
 */
const QUICK_ANSWERS = [
  {
    icon: Package,
    title: "Where is my order?",
    body: "Track any order and see its delivery estimate from your account.",
    href: "/orders",
    action: "Track orders",
  },
  {
    icon: Settings,
    title: "Update your details",
    body: "Change your delivery address, contact number or account settings.",
    href: "/account-settings",
    action: "Account settings",
  },
  {
    icon: Shield,
    title: "Is it right for my pet?",
    body: "Browse vet-reviewed guidance on food, health and everyday care.",
    href: "/kudlz-care",
    action: "KUDLZ Care",
  },
]

const FIELD_CLASS =
  "w-full rounded-xl border border-kudlz-border bg-white px-4 py-3 text-[15px] text-[#252672] outline-none transition-colors placeholder:text-[#9c9dbf] focus:border-kudlz-primary focus:ring-2 focus:ring-kudlz-primary/10"

const LABEL_CLASS =
  "mb-1.5 block text-[13px] font-semibold uppercase tracking-[0.08em] text-[#5c5d96]"

type Errors = Partial<Record<"name" | "email" | "message", string>>

export default function ContactPage() {
  const t = usePageCopy("contact")
  const topics = localize(TOPICS, t, null, "contact.topics")
  const quickAnswers = localize(QUICK_ANSWERS, t, null, "contact.quick")
  const { store } = useSiteContent()

  const [data, setData] = useState<StrapiContactPage | null>(null)
  const [loading, setLoading] = useState(true)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [topic, setTopic] = useState(topics[0])
  const [message, setMessage] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getContactPage().then((d) => {
      if (cancelled) return

      setData(d)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [])

  /*
   * Merged field by field rather than `data ?? FALLBACK`: Strapi returns an
   * object whose individual fields are null, so an object-level fallback never
   * fires and half-filled entries render half-empty sections.
   */
  const page: StrapiContactPage = useMemo(
    () => ({
      ...FALLBACK_CONTACT,
      ...Object.fromEntries(
        Object.entries(data ?? {}).filter(([, v]) => v !== null && v !== "")
      ),
      // An empty CMS list must not remove the section the footer's FAQ link targets (QA BUG-012).
      faqs: data?.faqs?.length ? data.faqs : FALLBACK_CONTACT.faqs,
    }),
    [data]
  )

  const supportEmail = page.email || store?.contactEmail
  const supportPhone = page.phone || store?.contactPhone
  const supportWhatsapp = page.whatsappNumber || store?.whatsappNumber

  if (loading) return <div className="page-loading" role="status">{t("contact.loading-contact-information", "Loading contact information...")}</div>

  function validate(): Errors {
    const next: Errors = {}

    if (!name.trim()) next.name = t("contact.error-name", "Please tell us your name.")
    if (!email.trim()) next.email = t("contact.error-email", "We need an email to reply to.")
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = t("contact.error-email-invalid", "That email doesn't look right.")
    if (message.trim().length < 10)
      next.message = t("contact.error-message", "Please add a little more detail (at least 10 characters).")

    return next
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending) return

    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSending(true)
    setSendError(null)
    try {
      await sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        subject: topic,
        message: message.trim(),
      })
      setSent(true)
    } catch (error) {
      const status = (error as { status?: number }).status
      setSendError(
        status === 429
          ? t("contact.error-rate-limited", "You've sent several messages recently. Please try again in a little while.")
          : t("contact.error-send", "We couldn't send your message. Please try again in a moment.")
      )
    } finally {
      setSending(false)
    }
  }

  function startAnother() {
    setName("")
    setEmail("")
    setPhone("")
    setTopic(topics[0])
    setMessage("")
    setErrors({})
    setSent(false)
  }

  return (
    <div className="kudlz-paper text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "Contact", path: "/contact" },
          ]),
          ...(page.faqs.length
            ? [faqPageSchema(page.faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      {/* ======================================================
          HERO
         ====================================================== */}
      <section className="page-intro border-b border-[#e6e7ef] bg-kudlz-bg">
        <div className="kudlz-container py-7 md:py-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex items-center gap-1.5 text-[12px] text-[#7e7fab]"
          >
            <Link href="/" className="inline-block py-1 transition-colors hover:text-kudlz-primary">
              {t("contact.home", "Home")}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-[#3c3e81]">{t("contact.contact", "Contact")}</span>
          </nav>

          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
            {t("contact.eyebrow", "Contact Us")}
          </p>

          <h1 className="kudlz-heading mt-2 max-w-[620px] text-[34px] leading-[1.04] sm:text-[42px] md:text-[48px]">
            {page.title}
          </h1>

          {page.description && (
            <p className="mt-4 max-w-[560px] text-[15px] leading-7 text-[#444586] md:text-[16px]">
              {page.description}
            </p>
          )}
        </div>
      </section>

      <div className="kudlz-container py-8 md:py-10">
        {/* ======================================================
            FORM + CHANNELS
           ====================================================== */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* ---------- Form ---------- */}
          <section className="rounded-3xl border border-kudlz-border bg-white p-6 md:p-9">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[26px]">
              {page.formHeading}
            </h2>
            {page.formIntro && (
              <p className="mt-2 text-[14.5px] leading-6 text-[#5c5d96]">
                {page.formIntro}
              </p>
            )}

            {sent ? (
              <div
                role="status"
                className="mt-6 rounded-2xl border border-[#d6d6e4] bg-[#f2f3f8] p-6 text-center"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e3e3ed] text-[#414384]">
                  <CheckCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-3 text-[16px] font-bold text-[#252672]">
                  {t("contact.thank-you-title", "Thank you for contacting us!")}
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-6 text-[#5d5e96]">
                  {t("contact.thank-you-line", "We've received your message and our team will get back to you shortly.")}
                </p>
                <button
                  type="button"
                  onClick={startAnother}
                  className="mt-4 text-[14px] font-bold text-kudlz-primary underline underline-offset-4"
                >
                  {t("contact.send-another", "Send another message")}
                </button>
              </div>
            ) : (
              <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS} htmlFor="contact-name">
                      {t("contact.label-name", "Your name")}
                    </label>
                    <input
                      id="contact-name"
                      className={FIELD_CLASS}
                      placeholder={t("contact.priya-sharma", "Priya Sharma")}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      aria-invalid={Boolean(errors.name)}
                    />
                    {errors.name && <FieldError>{errors.name}</FieldError>}
                  </div>

                  <div>
                    <label className={LABEL_CLASS} htmlFor="contact-email">
                      {t("contact.label-email", "Email")}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      className={FIELD_CLASS}
                      placeholder={t("contact.placeholder-email", "you@example.com")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && <FieldError>{errors.email}</FieldError>}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS} htmlFor="contact-phone">
                      {t("contact.label-phone", "Phone")} <span className="normal-case opacity-70">{t("contact.optional", "(optional)")}</span>
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      className={FIELD_CLASS}
                      placeholder={t("contact.placeholder-phone", "+91 90000 00000")}
                      value={phone}
                      inputMode="tel"
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d\s+]/g, ""))}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS} htmlFor="contact-topic">
                      {t("contact.label-topic", "What's it about?")}
                    </label>
                    <select
                      id="contact-topic"
                      className={FIELD_CLASS}
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    >
                      {topics.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS} htmlFor="contact-message">
                    {t("contact.label-message", "How can we help you and your pet?")}
                  </label>
                  <textarea
                    id="contact-message"
                    className={FIELD_CLASS}
                    rows={5}
                    placeholder={t("contact.tell-us-a-little-about-your", "Tell us a little about your pet and what you need...")}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    aria-invalid={Boolean(errors.message)}
                  />
                  {errors.message && <FieldError>{errors.message}</FieldError>}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={sending}
                    aria-busy={sending}
                    className="inline-flex items-center gap-2 rounded-full bg-kudlz-primary px-7 py-3 text-[14px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-kudlz-dark disabled:cursor-wait disabled:opacity-70"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {sending ? t("contact.sending", "Sending…") : t("contact.send", "Submit")}
                  </button>
                  <p className="text-[13px] leading-5 text-[#7e7fab]">
                    {t("contact.reply-time", "We reply within one working day.")}
                  </p>
                </div>

                {sendError && (
                  <p role="alert" className="text-[13.5px] font-medium text-[#c0392b]">
                    {sendError}
                  </p>
                )}
              </form>
            )}
          </section>

          {/* ---------- Channels ---------- */}
          <aside className="space-y-4">
            <div className="rounded-3xl bg-kudlz-primary p-6 text-white md:p-8">
              <h2 className="font-display text-[20px] font-semibold tracking-[-0.01em] md:text-[23px]">
                {page.serviceHeading}
              </h2>
              {page.serviceSubtitle && (
                <p className="mt-2 text-[14px] leading-6 text-white/70">
                  {page.serviceSubtitle}
                </p>
              )}

              <div className="mt-5 space-y-2.5">
                {supportWhatsapp && (
                  <ChannelRow
                    icon={MessageCircle}
                    label={t("contact.whatsapp", "WhatsApp")}
                    value={supportWhatsapp}
                    href={`https://wa.me/${supportWhatsapp.replace(/\D/g, "")}`}
                    external
                  />
                )}
                {supportPhone && (
                  <ChannelRow
                    icon={Headphones}
                    label={t("contact.call-us", "Call us")}
                    value={supportPhone}
                    href={`tel:${supportPhone.replace(/\s/g, "")}`}
                  />
                )}
                {supportEmail && (
                  <ChannelRow
                    icon={Mail}
                    label={t("contact.email-2", "Email")}
                    value={supportEmail}
                    href={gmailComposeUrl(supportEmail)}
                    external
                  />
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-kudlz-border bg-white p-6 md:p-8">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-kudlz-surface text-[#5f6097]">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-kudlz-primary">
                    {t("contact.support-hours", "Support hours")}
                  </p>
                  <p className="mt-1 text-[14px] leading-6 text-[#5c5d96]">
                    {t("contact.support-hours-days", "Monday to Saturday, 10:00 AM – 7:00 PM IST.")}
                    <br />
                    {t("contact.support-hours-sunday", "Messages sent on Sunday are answered the next working day.")}
                  </p>
                </div>
              </div>

              {page.address && (
                <div className="mt-5 flex items-start gap-3 border-t border-kudlz-divider pt-5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-kudlz-surface text-[#5f6097]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[15px] font-bold text-kudlz-primary">
                      {t("contact.our-address", "Our address")}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[14px] leading-6 text-[#5c5d96]">
                      {page.address}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* ======================================================
            QUICK ANSWERS
           ====================================================== */}
        <section className="mt-8 md:mt-10">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[27px]">
            {t("contact.quick-title", "Answers you might need right now")}
          </h2>
          <p className="mt-2 max-w-xl text-[14.5px] leading-6 text-[#5c5d96]">
            {t("contact.quick-line", "The quickest reply is often the one you don't have to wait for.")}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {quickAnswers.map(({ icon: Icon, title, body, href, action }) => (
              <Link
                key={title}
                href={href}
                className="group flex flex-col rounded-2xl border border-kudlz-border bg-white p-6 transition-colors hover:border-[#c7c8db]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-kudlz-surface text-[#5f6097]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[16px] font-bold text-kudlz-primary">
                  {title}
                </p>
                <p className="mt-1.5 flex-1 text-[14px] leading-6 text-[#5c5d96]">
                  {body}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-kudlz-primary">
                  {action}
                  <ChevronRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ======================================================
            GRIEVANCES, BUSINESS ENQUIRIES & SECURITY
            (from the KUDLZ Contact Us document — this page also serves
            the /contact-us route via a redirect in next.config.js)
           ====================================================== */}
        <section className="mt-8 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-3">
          <div className="rounded-2xl border border-kudlz-border bg-white p-6">
            <p className="text-[15px] font-bold text-kudlz-primary">{t("contact.grievances", "Grievances")}</p>
            <dl className="mt-2 space-y-1 text-[14px] leading-6 text-[#5c5d96]">
              <div>
                <dt className="inline font-semibold text-kudlz-primary">{t("contact.grievance-officer", "Grievance Officer:")} </dt>
                <dd className="inline">{t("contact.mahesh-tripathi-founder", "Mahesh Tripathi, Founder")}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-kudlz-primary">{t("contact.email", "Email:")} </dt>
                <dd className="inline"><EmailLink email={t("contact.grievance-email", "grievance@kudlz.pet")} /></dd>
              </div>
              <div>
                <dt className="inline font-semibold text-kudlz-primary">{t("contact.postal-address", "Postal address:")} </dt>
                <dd className="inline">
                  {t("contact.grievance-address", "15, Evershine Millennium Paradise Sector 1, Thakur Village Road, Thakur Village, Kandivali, Mumbai, Maharashtra 400101")}
                </dd>
              </div>
            </dl>
            <Link
              href="/grievance-redressal"
              className="mt-3 inline-block text-[13.5px] font-bold text-kudlz-primary underline underline-offset-2"
            >
              {t("contact.grievance-policy", "Grievance Redressal Policy")}
            </Link>
          </div>

          <div className="rounded-2xl border border-kudlz-border bg-white p-6">
            <p className="text-[15px] font-bold text-kudlz-primary">{t("contact.business-partnership-enquiries", "Business / Partnership Enquiries")}</p>
            <p className="mt-2 text-[14px] leading-6 text-[#5c5d96]"><EmailLink email={t("contact.business-email", "support@kudlz.pet")} /></p>
          </div>

          <div className="rounded-2xl border border-kudlz-border bg-white p-6">
            <p className="text-[15px] font-bold text-kudlz-primary">{t("contact.security", "Security")}</p>
            <p className="mt-2 text-[14px] leading-6 text-[#5c5d96]">
              {t("contact.security-line", "Never send passwords, OTPs, full card numbers or other authentication credentials by email or WhatsApp.")}
            </p>
          </div>
        </section>

        <p className="mt-5 text-[13px] leading-5 text-[#7e7fab]">
          {t("contact.legal-entity", "Legal entity: BNK NANOTECH | GSTIN: 27ABEFB4077F1ZI")}
        </p>

        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 text-[13px] font-medium text-[#c0392b]">{children}</p>
  )
}

function ChannelRow({
  icon: Icon,
  label,
  value,
  href,
  external,
}: {
  icon: typeof Mail
  label: string
  value: string
  href: string
  external?: boolean
}) {
  return (
    <a
      href={href}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 transition-colors hover:bg-white/[0.16]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold uppercase tracking-[0.1em] text-white/55">
          {label}
        </span>
        <span className="block truncate text-[15px] font-bold text-white">
          {value}
        </span>
      </span>
    </a>
  )
}
