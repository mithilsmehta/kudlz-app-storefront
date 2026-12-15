import Link from "next/link"
import Image from "next/image"
import { Instagram, Facebook, Youtube, Mail, Phone, MessageCircle } from "@/components/icons"
import CookieSettingsLink from "@/components/cookie-consent/CookieSettingsLink"
import type { StrapiFooter, StrapiStore } from "@/lib/strapi"

/** Charwaha's public site. */
const CHARWAHA_URL = "https://charwaha.com/"

/** Shown when the store entry in Strapi leaves a field empty; the same details the account pages already list. */
const CONTACT_FALLBACK = { email: "support@kudlz.pet", phone: "+91-9036971277", whatsapp: "+91-8010038309" }

/** Shown under the logo when the store entry in Strapi leaves its tagline empty. */
const TAGLINE_FALLBACK = "Dog and cat care from the Charwaha family. All Heart. All Paws. All Yours."

/**
 * The footer's link columns when Strapi's Footer entry for this store has none.
 * Strapi holds the same four columns (SHOP, CUSTOMER CARE, MY ACCOUNT, ABOUT KUDLZ)
 * and wins when it has them, so a link can be changed without a release.
 */
const COLUMNS = [
  {
    title: "SHOP",
    links: [
      { url: "/dog", label: "Dogs" },
      { url: "/cat", label: "Cats" },
      { url: "/shop-by-need", label: "Shop by Need" },
      { url: "/shop-by-brand", label: "Shop by Brand" },
      { url: "/offers", label: "Offers" },
      { url: "/kudlz-care", label: "KUDLZ Care" },
      { url: "/products", label: "All Categories" },
    ],
  },
  {
    title: "CUSTOMER CARE",
    links: [
      { url: "/contact", label: "Contact Us" },
      { url: "/shipping-policy", label: "Shipping" },
      { url: "/return-exchange", label: "Return & Exchange" },
      { url: "/orders", label: "Track Order" },
      { url: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "MY ACCOUNT",
    links: [
      { url: "/profile", label: "My Account" },
      { url: "/profile/pets", label: "My Pets" },
      { url: "/orders", label: "My Orders" },
      // Hidden for now: { url: "/profile/subscriptions", label: "Subscriptions" },
      { url: "/wishlist", label: "Wishlist" },
      { url: "/profile/points", label: "Rewards" },
      { url: "/addresses", label: "Addresses" },
    ],
  },
  {
    title: "ABOUT KUDLZ",
    links: [
      { url: "/about-us", label: "About Us" },
      { url: "/our-founders", label: "Our Founders" },
      { url: "/blog", label: "Blog" },
      { url: "/#karma", label: "KUDLZ Karma" },
      { url: CHARWAHA_URL, label: "Charwaha" },
    ],
  },
]

/**
 * Social links, in the design's order. The URLs come from the store's
 * socialLinks in Strapi (lib/strapi.ts); a platform with no URL set there is
 * left out rather than rendered as a dead "#" link.
 */
const SOCIAL_PLATFORMS = [
  { label: "Instagram", key: "socialInstagram", icon: Instagram },
  { label: "YouTube", key: "socialYoutube", icon: Youtube },
  { label: "Facebook", key: "socialFacebook", icon: Facebook },
] as const

const LEGAL_LINKS = [
  { url: "/privacy-policy", label: "Privacy Policy" },
  { url: "/terms-and-conditions", label: "Terms & Conditions" },
  { url: "/disclaimer", label: "Disclaimer" },
  { url: "/grievance-redressal", label: "Grievance Redressal" },
]

/** Internal routes go through next/link; anything absolute opens in a new tab. */
function FooterLink({ url, label, className }: { url: string; label: string; className: string }) {
  return /^https?:/.test(url) ? (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      {label}
    </a>
  ) : (
    <Link prefetch={false} href={url} className={className}>
      {label}
    </Link>
  )
}

/**
 * `store` comes from RootLayout, which already fetched it for
 * SiteContentProvider/generateMetadata — fetching it again here would be a
 * second, redundant Strapi round-trip on every single page load.
 * `footer` is the Strapi Footer entry; its columns replace COLUMNS when it has any.
 * `t` reads the footer's other lines from Strapi (Page Text "Header & footer"), passed down by RootLayout.
 */
export default function Footer({ store, footer, t = (_key, fallback) => fallback, img = (_key, fallback) => fallback }: { store: StrapiStore | null; footer?: StrapiFooter | null; t?: (key: string, fallback: string) => string; img?: (key: string, fallback: string) => string }) {
  const logo = img("site.logo-white", "/images/logo/kudlz-logo-white.svg")
  const charwahaLogo = img("site.charwaha-logo", "/images/logo/charwaha-logo.webp")
  const legal = [
    { url: t("site.legal-privacy-url", LEGAL_LINKS[0].url), label: t("site.legal-privacy", LEGAL_LINKS[0].label) },
    { url: t("site.legal-terms-url", LEGAL_LINKS[1].url), label: t("site.legal-terms", LEGAL_LINKS[1].label) },
    { url: t("site.legal-disclaimer-url", LEGAL_LINKS[2].url), label: t("site.legal-disclaimer", LEGAL_LINKS[2].label) },
    { url: t("site.legal-grievance-url", LEGAL_LINKS[3].url), label: t("site.legal-grievance", LEGAL_LINKS[3].label) },
  ]
  const brandName = store?.name || "KUDLZ"
  const columns = footer?.columns?.some((column) => column.title && column.links?.length) ? footer.columns : COLUMNS
  const socialLinks = SOCIAL_PLATFORMS
    .map((social) => ({ ...social, href: store?.[social.key] }))
    .filter((social): social is typeof social & { href: string } => Boolean(social.href))

  const email = store?.contactEmail || CONTACT_FALLBACK.email
  const phone = store?.contactPhone || CONTACT_FALLBACK.phone
  const whatsapp = store?.whatsappNumber || CONTACT_FALLBACK.whatsapp
  const contacts = [
    { href: `mailto:${email}`, label: email, icon: Mail },
    { href: `tel:${phone.replace(/[^+\d]/g, "")}`, label: phone, icon: Phone },
    { href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`, label: `${t("site.footer-whatsapp", "WhatsApp")} ${whatsapp}`, icon: MessageCircle },
  ]
  const linkClass = "text-[15.5px] transition-colors hover:text-white"

  return (
    <footer className="relative mt-8 bg-kudlz-primary pb-[calc(10rem+env(safe-area-inset-bottom))] pt-14 text-white/80 md:pb-7 md:pt-[70px]">
      {/* Phone: the bottom padding lifts the last row above the TabBar and the Ask Teddy launcher (5rem + 72px tall). */}
      <div className="kudlz-container">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.6fr_repeat(4,1fr)] lg:gap-x-7">
          <div className="col-span-2 lg:col-span-1">
            <Image src={logo} alt={brandName} width={1303} height={378} className="h-[51px] w-auto" unoptimized={logo.startsWith("http")} />
            {/* A way out to Charwaha's own site; a new tab so a shopper mid-basket keeps the store. */}
            <a href={CHARWAHA_URL} target="_blank" rel="noreferrer" aria-label={`${t("site.footer-part-of", "A part of")} Charwaha (opens in a new tab)`} className="mt-3.5 inline-flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2 transition-opacity hover:opacity-90">
              <span className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-kudlz-primary/70">{t("site.footer-part-of", "A part of")}</span>
              <Image src={charwahaLogo} alt="Charwaha" width={1200} height={281} sizes="120px" className="h-6 w-auto" unoptimized={charwahaLogo.startsWith("http")} />
            </a>
            <p className="mt-3.5 max-w-[34ch] text-[15.5px] text-white">{store?.tagline || TAGLINE_FALLBACK}</p>
            <ul className="mt-3.5 grid justify-items-start gap-1">
              {contacts.map((c) => (
                <li key={c.label}>
                  <a href={c.href} {...(c.href.startsWith("https") ? { target: "_blank", rel: "noreferrer" } : {})} className="inline-flex min-h-9 items-center gap-2.5 text-[15.5px] transition-colors hover:text-kudlz-coral">
                    <c.icon className="h-5 w-5 text-kudlz-coral" aria-hidden="true" />{c.label}
                  </a>
                </li>
              ))}
            </ul>
            {socialLinks.length > 0 && (
              <ul className="mt-4 flex items-center gap-2.5">
                {socialLinks.map((social) => (
                  <li key={social.label}>
                    <a href={social.href} target="_blank" rel="noreferrer" aria-label={`${social.label} (opens in a new tab)`} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
                      <social.icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[14px] font-bold uppercase tracking-[0.12em] text-white">{column.title}</p>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}><FooterLink url={link.url} label={link.label} className={linkClass} /></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Copyright left, policy links flush to the right edge. (This row used to reserve ~330px on the right for the
            fixed Ask Teddy launcher; that launcher is hidden, so the reservation only pushed the links off the corner.
            Restore md:pr-[max(0px,calc(330px_-_max(var(--kudlz-gutter),(100vw_-_var(--kudlz-max))_/_2)))] if it returns.) */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-white/10 pt-6 text-[14.5px]">
          <p className="text-[13.5px] text-white/65">{store?.copyrightText || `© ${new Date().getFullYear()} ${brandName}. ${t("site.footer-rights", "All rights reserved.")}`}</p>
          <nav aria-label="Policies" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-white/85">
            <FooterLink {...legal[0]} className="inline-block py-0.5 transition-colors hover:text-white" />
            <FooterLink {...legal[1]} className="inline-block py-0.5 transition-colors hover:text-white" />
            <CookieSettingsLink />
            <FooterLink {...legal[2]} className="inline-block py-0.5 transition-colors hover:text-white" />
            <FooterLink {...legal[3]} className="inline-block py-0.5 transition-colors hover:text-white" />
          </nav>
        </div>
      </div>
    </footer>
  )
}
