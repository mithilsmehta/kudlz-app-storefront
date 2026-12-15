import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seoMetadata"
import Image from "next/image"
import Link from "next/link"

import { getOurFoundersPage, getTeamMembers, type StrapiOurFoundersPage, type StrapiTeamMember, getPageCopy } from "@/lib/strapi"
import { ArrowRight, ChevronRight, PawPrint } from "@/components/icons"
import Reveal from "@/components/home/Reveal"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

/**
 * Mirrors the live Strapi content field-for-field, so the
 * page shows the real content (not generic placeholder copy) even when
 * Strapi is unreachable. Keep the two in sync by hand when either one changes.
 */
const FALLBACK_FOUNDERS: StrapiOurFoundersPage = {
  heroEyebrow: "Our Founders",
  heroTitle: "The People Behind KUDLZ",
  heroBody:
    "Every wagging tail, every \"you okay, buddy?\", every 47 photos of your dog doing absolutely nothing: someone had to believe pet parenting deserved better.\n\nMeet the people who started KUDLZ.",
  heroCtaPrimaryLabel: "Shop All Products",
  heroCtaPrimaryLink: "/products",
  heroCtaSecondaryLabel: "About Us",
  heroCtaSecondaryLink: "/about-us",
  teamSectionTitle: "Meet the Founders",
  teamSectionSubtitle: "The people building KUDLZ, one cuddle at a time.",
  closingTitle: "Welcome to KUDLZ",
  closingBody:
    "A place for pets. A community for pet parents. A little more kindness for every animal we can reach.\n\nCome for the food. Stay for the community. Come back for the cuddles.",
  finalTagline: "One cuddle is never enough.",
  closingCtaPrimaryLabel: "Shop All Products",
  closingCtaPrimaryLink: "/products",
  closingCtaSecondaryLabel: "Contact us",
  closingCtaSecondaryLink: "/contact",
  faqs: [],
}

/**
 * Mirrors the live Strapi team members field-for-field (minus photos,
 * which only exist once uploaded in Strapi), shown only when Strapi returns
 * no team members at all, e.g. it's unreachable.
 */
const FALLBACK_TEAM_MEMBERS: StrapiTeamMember[] = [
  {
    id: -1,
    name: "Pankaj Kumar Mishra",
    role: "Founder",
    bio: "Pankaj brings more than 25 years of global leadership experience, including senior roles with organizations such as BNP Paribas and JPMorgan Chase.\n\nHis career has been about building organizations, solving complex problems, creating high-performing teams and using technology and operational excellence to make things work better.\n\nBut KUDLZ is a different kind of passion project. Here, the mission is simple: make it easier for people to give their pets a healthier, happier and more loved life, and perhaps build something that makes the world a little kinder to animals along the way.",
  },
  {
    id: -2,
    name: "Mahendra Singh",
    role: "Founder",
    bio: "Mahendra has spent more than 20 years in the world of advertising and brand building, working with leading agencies including Ogilvy, Bates and DDB Mudra, and helping build brands for organizations such as Unilever, American Express, ITC, Castrol, IBM, DHL and Vodafone.\n\nHe knows how to understand people, build brands and make ideas matter. But behind all of that is something much more personal: a lifelong love for animals.\n\nKUDLZ brings those two worlds together: his experience in building meaningful brands and his passion for creating a better world for pets and animals.",
  },
  {
    id: -3,
    name: "Bhanu Dasgupta",
    role: "Co-Founder & Chief Strategy and Sales Officer",
    bio: "Bhanu brings 23 years of senior enterprise leadership experience, with a career spanning technology, strategy, governance, partnerships and business growth, including leadership experience with global technology companies such as Salesforce and Oracle.\n\nAt KUDLZ, Bhanu is focused on turning the big idea into a scalable business: building partnerships, expanding the market, creating strong customer and commercial foundations and helping KUDLZ grow into a truly national pet ecosystem.\n\nBecause yes, love is at the heart of KUDLZ. But someone also has to make sure the food arrives on time.",
  },
  {
    id: -4,
    name: "Anil Shenoy",
    role: "Co-Founder & Chief Technology Officer",
    bio: "Anil Shenoy is a results-oriented technology leader with over 25 years of experience driving digital transformation and software delivery across diverse global industries.\n\nAn expert in platform engineering, fintech and payments, Anil has consistently guided organizations, from dynamic technology startups such as Pine Labs and MetricStream to global giants including IBM and GE, towards operational excellence and peak engineering efficiency.\n\nKnown for building high-performing technical teams from the ground up, Anil brings the leadership and technical depth needed to ensure that KUDLZ's technology infrastructure remains agile, scalable, and perfectly aligned with its strategic vision.\n\nAt KUDLZ, he is helping build the digital foundation for a pet ecosystem that can grow with the needs of pets, pet parents, partners and communities across India.",
  },
]

/**
 * Local founder portraits, keyed by slugOf(name). Used whenever Strapi has no
 * photo uploaded for that member, so the page never falls back to initials
 * for a founder we already have a photo of. A photo uploaded in Strapi wins.
 */
const FOUNDER_PHOTOS: Record<string, string> = {
  "pankaj-kumar-mishra": "/images/founders/pankaj-kumar-mishra.jpg",
  "mahendra-singh": "/images/founders/mahendra-singh.jpg",
  /*
   * THE LAST TWO ENTRIES CROSS OVER ON PURPOSE — this is not a typo.
   *
   * The two files in public/images/founders/ were saved under each other's
   * names: bhanu-dasgupta.jpg is the portrait of Anil Shenoy, and
   * anil-shenoy.jpg is the portrait of Bhanu Dasgupta. The page showed each
   * founder as the other person.
   *
   * Corrected here, in the mapping, rather than by renaming the two files,
   * because the filenames are also what a photo uploaded in Strapi would
   * eventually replace and swapping images on disk is the kind of change that
   * is easy to undo by accident. If the files are ever renamed to match their
   * subjects, these two lines must be put back the obvious way round.
   */
  "bhanu-dasgupta": "/images/founders/anil-shenoy.jpg",
  "anil-shenoy": "/images/founders/bhanu-dasgupta.jpg",
}

function Paragraphs({ text, className }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <>
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i} className={className}>
          {para}
        </p>
      ))}
    </>
  )
}

function splitParagraphs(text?: string): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}

function slugOf(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

/**
 * Pulls the first "N years" out of a bio so the hero can show combined
 * experience. Derived from whatever the CMS holds, so it never drifts from
 * the bios themselves; a bio that doesn't mention it contributes 0.
 */
function yearsOf(bio?: string) {
  const match = bio?.match(/(\d{1,2})\+?\s+years/i)
  return match ? Number(match[1]) : 0
}

/** Initials shown when a founder has no photo yet. */
function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")

  return (
    <div
      className={`flex items-center justify-center bg-kudlz-surface font-display font-semibold text-[#5f6097] ${className ?? ""}`}
      aria-hidden="true"
    >
      {initials || <PawPrint className="h-6 w-6" />}
    </div>
  )
}

function FounderPortrait({ member, index }: { member: StrapiTeamMember; index: number }) {
  const even = index % 2 === 0
  return (
    <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[380px]">
      {/* Offset backing block — frames the photo like a print */}
      <div
        className={`absolute inset-0 rounded-[28px] bg-kudlz-surface ${
          even ? "translate-x-3 translate-y-3" : "-translate-x-3 translate-y-3"
        }`}
        aria-hidden="true"
      />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-kudlz-border bg-kudlz-surface">
        {member.photoUrl ? (
          <Image
            src={member.photoUrl}
            alt={member.name}
            fill
            loading="lazy"
            sizes="(min-width: 768px) 380px, 90vw"
            className="object-cover object-top"
          />
        ) : (
          <InitialsAvatar name={member.name} className="h-full w-full text-[56px]" />
        )}
      </div>
      <span
        className={`absolute -top-4 flex h-12 w-12 items-center justify-center rounded-full bg-kudlz-primary font-display text-[16px] font-semibold text-white shadow-[0_8px_20px_rgba(34,36,112,0.25)] ${
          even ? "-left-3" : "-right-3"
        }`}
        aria-hidden="true"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
    </div>
  )
}

function FounderProfile({ member, index }: { member: StrapiTeamMember; index: number }) {
  const [lead, ...rest] = splitParagraphs(member.bio)
  const reversed = index % 2 === 1

  return (
    <article
      id={slugOf(member.name)}
      className="grid scroll-mt-28 grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 lg:gap-12"
    >
      <Reveal className={reversed ? "md:order-2" : ""}>
        <FounderPortrait member={member} index={index} />
      </Reveal>

      <Reveal delayMs={100} className={`md:pt-4 ${reversed ? "md:order-1" : ""}`}>
        {member.role && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4d4e3] bg-kudlz-bg px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#5f6098]">
            <PawPrint className="h-3 w-3" aria-hidden="true" />
            {member.role}
          </span>
        )}

        <h3 className="kudlz-heading mt-4 text-[28px] leading-[1.1] md:text-[36px]">{member.name}</h3>

        {lead && (
          <p className="mt-5 border-l-2 border-[#a1a2c2] pl-5 font-display text-[17px] leading-8 text-kudlz-primary md:text-[19px]">
            {lead}
          </p>
        )}

        {rest.map((para, i) => (
          <p key={i} className="mt-4 text-[15px] leading-7 text-[#51528e] md:text-[16px]">
            {para}
          </p>
        ))}
      </Reveal>
    </article>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getOurFoundersPage())?.seo
  return pageMetadata(seo, {
    title: "Our Founders",
    description:
      "Meet the people behind Kudlz, the dog and cat care brand from the Charwaha family.",
    path: "/our-founders",
  })
}

export default async function OurFoundersPage() {
  const t = await getPageCopy("our-founders")
  const [foundersData, fetchedTeamMembers] = await Promise.all([getOurFoundersPage(), getTeamMembers()])
  const teamMembers = (fetchedTeamMembers.length > 0 ? fetchedTeamMembers : FALLBACK_TEAM_MEMBERS).map((m) => ({
    ...m,
    photoUrl: m.photoUrl || FOUNDER_PHOTOS[slugOf(m.name)],
  }))

  const filled = Object.fromEntries(
    Object.entries(foundersData ?? {}).filter(
      ([, v]) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)
    )
  )
  const page: StrapiOurFoundersPage = { ...FALLBACK_FOUNDERS, ...filled }

  const combinedYears = teamMembers.reduce((sum, m) => sum + yearsOf(m.bio), 0)

  return (
    <div className="kudlz-paper text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "Our Founders", path: "/our-founders" },
          ]),
          ...(page.faqs.length
            ? [faqPageSchema(page.faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      {/* ==============================================
          HERO — centered intro + founder roster
         ============================================== */}
      <section className="page-intro relative overflow-hidden border-b border-[#e6e7ef] bg-kudlz-bg">
        <PawPrint
          className="pointer-events-none absolute -left-10 top-10 h-40 w-40 -rotate-12 text-kudlz-primary/[0.04]"
          aria-hidden="true"
        />
        <PawPrint
          className="pointer-events-none absolute -right-8 bottom-6 h-52 w-52 rotate-12 text-kudlz-primary/[0.04]"
          aria-hidden="true"
        />

        <div className="kudlz-container relative py-8 md:py-10">
          <Reveal className="mx-auto max-w-3xl text-center">
            <nav
              aria-label="Breadcrumb"
              className="mb-5 flex items-center justify-center gap-1.5 text-[12px] text-[#7e7fab]"
            >
              <Link href="/" className="transition-colors hover:text-kudlz-primary">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-[#3c3e81]">{t("our-founders.our-founders", "Our Founders")}</span>
            </nav>

            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7475a5]">{page.heroEyebrow}</p>

            <h1 className="kudlz-heading mx-auto mt-3 max-w-[680px] text-[34px] leading-[1.08] sm:text-[44px] md:text-[54px]">
              {page.heroTitle}
            </h1>

            <Paragraphs
              text={page.heroBody}
              className="mx-auto mt-5 max-w-[560px] text-[15px] leading-7 text-[#444586] md:text-[16.5px] [&:not(:first-of-type)]:mt-3"
            />

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {page.heroCtaPrimaryLabel && (
                <Link
                  href={page.heroCtaPrimaryLink || "/products"}
                  className="inline-flex items-center gap-2 rounded-full bg-kudlz-primary px-6 py-3 text-[14px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-kudlz-dark"
                >
                  {page.heroCtaPrimaryLabel}
                </Link>
              )}
              {page.heroCtaSecondaryLabel && (
                <Link
                  href={page.heroCtaSecondaryLink || "/about-us"}
                  className="inline-flex items-center gap-2 rounded-full border border-[#c7c8db] px-6 py-3 text-[14px] font-bold uppercase tracking-wide text-kudlz-primary transition-colors hover:bg-kudlz-surface"
                >
                  {page.heroCtaSecondaryLabel}
                </Link>
              )}
            </div>
          </Reveal>

          {/* Roster — every founder at a glance; each one jumps to their profile */}
          {teamMembers.length > 0 && (
            <Reveal delayMs={120} className="mx-auto mt-6 max-w-4xl md:mt-8">
              <div className="rounded-[28px] border border-kudlz-border bg-white/80 p-4 shadow-[0_10px_30px_rgba(28,30,108,0.06)] backdrop-blur md:p-5">
                <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {teamMembers.map((member) => (
                    <li key={member.id}>
                      <a
                        href={`#${slugOf(member.name)}`}
                        className="group flex flex-col items-center gap-2.5 rounded-2xl px-2 py-3 text-center transition-colors hover:bg-kudlz-bg"
                      >
                        <span className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-white shadow-[0_4px_12px_rgba(28,30,108,0.12)] ring-1 ring-kudlz-border transition-transform duration-200 group-hover:-translate-y-0.5 md:h-[72px] md:w-[72px]">
                          {member.photoUrl ? (
                            <Image src={member.photoUrl} alt="" fill sizes="72px" className="object-cover object-top" />
                          ) : (
                            <InitialsAvatar name={member.name} className="h-full w-full text-[20px]" />
                          )}
                        </span>
                        <span>
                          <span className="block text-[14px] font-bold leading-tight text-kudlz-primary">
                            {member.name}
                          </span>
                          {member.role && (
                            <span className="mt-1 block text-[11.5px] font-semibold uppercase leading-snug tracking-wide text-[#7475a5]">
                              {member.role}
                            </span>
                          )}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>

                {combinedYears > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-t border-[#e7e7ef] pt-3 text-[13px] text-[#5c5d96]">
                    <span>
                      <strong className="font-display text-[16px] text-kudlz-primary">{combinedYears}+</strong>{" "}
                      {t("our-founders.years-of-combined-leadership", "years of combined leadership")}
                    </span>
                    <span className="hidden h-1 w-1 rounded-full bg-[#c7c8db] sm:block" aria-hidden="true" />
                    <span>
                      <strong className="font-display text-[16px] text-kudlz-primary">{teamMembers.length}</strong>{" "}
                      {teamMembers.length === 1 ? t("our-founders.founder-one-mission", "founder, one mission") : t("our-founders.founders-one-mission", "founders, one mission")}
                    </span>
                  </div>
                )}
              </div>
            </Reveal>
          )}

          {page.heroImageUrl && (
            <Reveal
              delayMs={180}
              className="relative mx-auto mt-10 aspect-[21/9] max-w-5xl overflow-hidden rounded-[28px]"
            >
              <Image
                src={page.heroImageUrl}
                alt={t("our-founders.our-founders", "Our Founders")}
                fill
                priority
                sizes="(min-width: 1024px) 1024px, 100vw"
                className="object-cover"
              />
            </Reveal>
          )}
        </div>
      </section>

      <div className="kudlz-container py-10 md:py-14">
        {/* ==============================================
            FOUNDERS — alternating editorial profiles
           ============================================== */}
        {teamMembers.length > 0 && (
          <section>
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="kudlz-heading text-[28px] leading-tight md:text-[36px]">{page.teamSectionTitle}</h2>
              {page.teamSectionSubtitle && (
                <p className="mt-3 text-[15px] leading-6 text-[#5c5d96]">{page.teamSectionSubtitle}</p>
              )}
              <div className="mx-auto mt-5 flex items-center justify-center gap-2 text-[#a1a2c2]" aria-hidden="true">
                <span className="h-px w-10 bg-current" />
                <PawPrint className="h-4 w-4" />
                <span className="h-px w-10 bg-current" />
              </div>
            </Reveal>

            <div className="mt-8 space-y-12 md:mt-10 md:space-y-16">
              {teamMembers.map((member: StrapiTeamMember, i) => (
                <FounderProfile key={member.id} member={member} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* ==============================================
            CLOSING CTA
           ============================================== */}
        {page.closingTitle && (
          <Reveal>
            <section className="relative mt-12 overflow-hidden rounded-[32px] bg-kudlz-primary px-8 py-10 text-center text-white md:mt-16 md:px-16 md:py-12">
              <PawPrint
                className="pointer-events-none absolute -left-6 -top-6 h-36 w-36 -rotate-12 text-white/[0.06]"
                aria-hidden="true"
              />
              <PawPrint
                className="pointer-events-none absolute -bottom-8 -right-4 h-44 w-44 rotate-12 text-white/[0.06]"
                aria-hidden="true"
              />
              <div className="relative">
                <h2 className="font-display text-[28px] font-semibold tracking-[-0.02em] md:text-[38px]">
                  {page.closingTitle}
                </h2>
                <Paragraphs
                  text={page.closingBody}
                  className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-white/75 md:text-[16px] [&:not(:first-of-type)]:mt-3"
                />
                {page.finalTagline && (
                  <p className="mt-7 font-display text-[22px] font-semibold italic text-[#ff7b00] md:text-[28px]">
                    &ldquo;{page.finalTagline}&rdquo;
                  </p>
                )}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  {page.closingCtaPrimaryLabel && (
                    <Link
                      href={page.closingCtaPrimaryLink || "/products"}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-[14px] font-bold uppercase tracking-wide text-kudlz-primary transition-opacity hover:opacity-90"
                    >
                      {page.closingCtaPrimaryLabel}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  {page.closingCtaSecondaryLabel && (
                    <Link
                      href={page.closingCtaSecondaryLink || "/contact"}
                      className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3 text-[14px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-white/10"
                    >
                      {page.closingCtaSecondaryLabel}
                    </Link>
                  )}
                </div>
              </div>
            </section>
          </Reveal>
        )}

        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
