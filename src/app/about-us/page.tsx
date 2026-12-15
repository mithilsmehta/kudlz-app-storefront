import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seoMetadata"
import Image from "next/image"
import Link from "next/link"

import { getAboutPage, type StrapiAboutPage } from "@/lib/strapi"
import {
  ChevronRight,
  PawPrint,
  Heart,
  Target,
  Compass,
  Sparkles,
  ShoppingBag,
  HeartPulse,
  Users,
  PartyPopper,
} from "@/components/icons"
import Reveal from "@/components/home/Reveal"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

/**
 * Mirrors the live Strapi content field-for-field, so the page
 * shows the real content — not generic placeholder copy — even when Strapi
 * is unreachable. Keep the two in sync by hand when either one changes.
 */
const FALLBACK_ABOUT: StrapiAboutPage = {
  heroEyebrow: "About Us",
  heroTitle: "We didn't choose pets. They chose us.",
  heroBody:
    "KUDLZ brings together everyday food, treats and toys with grooming, health and care services, built for the entire pet-parent journey, not just a shopping cart.\n\nWe're part of the Charwaha ecosystem, where the same standard of care that goes into a bag of dog food also guides how we think about aquatics, poultry and community animal welfare.",
  heroCtaPrimaryLabel: "Shop All Products",
  heroCtaPrimaryLink: "/products",
  heroCtaSecondaryLabel: "Our Founders",
  heroCtaSecondaryLink: "/our-founders",
  storySectionTitle: "Our Story",
  storySections: [
    {
      title: "One Cuddle Is Never Enough",
      body: "KUDLZ grew from a simple idea shared by its founders, Pankaj Kumar Mishra and Mahendra Singh.\n\nThe two had already begun building Charwaha, a business created to make animal-care products more accessible by simplifying the supply chain and making quality products available more efficiently across India.\n\nBut as they spent more time thinking about pets and the people who love them, another idea began to take shape: what if there was a place built entirely around the relationship between pets and their people?\n\nNot just another online store. Not just a place to buy pet food. But a place that understands that being a pet parent is about so much more than shopping: feeding them, keeping them healthy, taking them for walks, finding someone trustworthy to look after them, learning how to care for them better, celebrating their little victories, sharing their funniest moments, and finding a community of people who understand why you have 47 photos of your dog doing absolutely nothing.\n\nThat place became KUDLZ.",
    },
    {
      title: "From Pet Products to Pet Life",
      body: "We believe looking after a pet should feel joyful, not complicated.\n\nSo KUDLZ brings together the things that make pet parenting easier and better: from everyday food, treats and toys to grooming, accessories, health and care services.\n\nBut we're building something bigger than a catalogue. We're building a pet ecosystem. A place where pet parents can discover, shop, book, learn, share and connect.\n\nBecause your pet doesn't experience life in categories. They simply experience life with you. And we want KUDLZ to be there for all of it.",
    },
    {
      title: "Why KUDLZ?",
      body: "Because one cuddle is never enough.\n\nWe wanted a name that felt like what pets bring into our lives: warmth, happiness, connection and a little bit of chaos. The kind of chaos you wouldn't trade for anything.\n\nKUDLZ is about those everyday moments that make having a pet so special. More love. More care. More connection. More moments together. More cuddles.\n\nThat's KUDLZ.",
    },
    {
      title: "And Then There Are the Ones Who Need Us Too",
      body: "Our love for animals doesn't stop at the pets who have a home.\n\nAcross our cities and neighborhoods are countless animals who depend on the kindness of people who choose to care: people who put out a bowl of food, make sure a community dog gets a meal, foster a rescued animal, help an animal find a forever home, or simply stop and say, \"You okay, buddy?\"\n\nWe believe that kindness deserves to be recognized. That's why we're building KUDLZ Karma, a community for people who go beyond their own pets to care for animals around them.\n\nEvery bowl counts. Every rescue matters. Every foster matters. Every little act of kindness can make an animal's day, or change its life.\n\nKUDLZ Karma: you care for them. We care for you.",
    },
  ],
  missionVisionSectionTitle: "Our Mission & Vision",
  missionVisionItems: [
    {
      title: "Our Mission",
      body: "Pets deserve better: better nutrition, better care, better products and better access to trusted services.\n\nPet parents deserve better too: better choices, better information, better value and less hassle.\n\nAnd animals everywhere, with or without a home, deserve more kindness.",
    },
    {
      title: "Our Vision",
      body: "Today, we're starting with dogs and cats. Tomorrow, we want KUDLZ to become the place pet parents think of whenever they ask, \"What does my pet need?\"\n\nWe don't have all the answers yet. But we know why we're here: to make pet parenting easier, pet care more joyful, and to bring pet parents and the animals who need them a little closer together.",
    },
  ],
  pillarsSectionTitle: "More Than a Pet Store",
  pillars: [
    { title: "Shop", description: "Find the food, treats, toys and everyday essentials your pet loves.", icon: "ShoppingBag" },
    { title: "Care", description: "Discover services and support that help your pet live a healthier, happier life.", icon: "HeartPulse" },
    { title: "Connect", description: "Meet other pet parents, share experiences and become part of a community that gets it.", icon: "Users" },
    { title: "Celebrate", description: "Because every pet has a story worth sharing.", icon: "PartyPopper" },
    { title: "Give back", description: "Through KUDLZ Karma, help extend that care to animals who need it most.", icon: "Heart" },
  ],
  closingTitle: "Welcome to KUDLZ",
  closingBody:
    "A place for pets. A community for pet parents. A little more kindness for every animal we can reach.\n\nCome for the food. Stay for the community. Come back for the cuddles.",
  closingCtaPrimaryLabel: "Shop All Products",
  closingCtaPrimaryLink: "/products",
  closingCtaSecondaryLabel: "Contact us",
  closingCtaSecondaryLink: "/contact",
  faqs: [],
}

const MISSION_ICONS = [Target, Compass, Sparkles, Heart]

const PILLAR_ICONS: Record<string, typeof ShoppingBag> = {
  ShoppingBag,
  HeartPulse,
  Users,
  PartyPopper,
  Heart,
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

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getAboutPage())?.seo
  return pageMetadata(seo, {
    title: "About Us",
    description:
      "Kudlz is the dog and cat care brand from the Charwaha family. Read our story, what we believe, and why we make pet care simple.",
    path: "/about-us",
  })
}

export default async function AboutUsPage() {
  const aboutData = await getAboutPage()

  const filled = Object.fromEntries(
    Object.entries(aboutData ?? {}).filter(
      ([, v]) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)
    )
  )
  const page: StrapiAboutPage = { ...FALLBACK_ABOUT, ...filled }

  return (
    <div className="kudlz-paper text-[#252672]">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "About Us", path: "/about-us" },
          ]),
          ...(page.faqs.length
            ? [faqPageSchema(page.faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      {/* ==============================================
          HERO
         ============================================== */}
      <section className="page-intro relative overflow-hidden border-b border-[#e6e7ef] bg-kudlz-bg">
        <div className="kudlz-container relative grid min-h-[380px] grid-cols-1 items-center gap-8 py-10 md:min-h-[420px] md:grid-cols-[0.95fr_1.05fr] md:py-0">
          <Reveal className="relative z-20 py-3 md:py-10">
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-[12px] text-[#7e7fab]">
              <Link href="/" className="inline-block py-1 transition-colors hover:text-kudlz-primary">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-[#3c3e81]">About Us</span>
            </nav>

            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
              {page.heroEyebrow}
            </p>

            <h1 className="kudlz-heading mt-2 max-w-[560px] text-[36px] leading-[1.05] sm:text-[44px] md:text-[48px]">
              {page.heroTitle}
            </h1>

            <Paragraphs
              text={page.heroBody}
              className="mt-4 max-w-[520px] text-[15px] leading-7 text-[#444586] md:text-[16px] [&:not(:first-of-type)]:mt-3"
            />

            <div className="mt-6 flex flex-wrap items-center gap-3">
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
                  href={page.heroCtaSecondaryLink || "/our-founders"}
                  className="inline-flex items-center gap-2 rounded-full border border-[#c7c8db] px-6 py-3 text-[14px] font-bold uppercase tracking-wide text-kudlz-primary transition-colors hover:bg-kudlz-surface"
                >
                  {page.heroCtaSecondaryLabel}
                </Link>
              )}
            </div>
          </Reveal>

          <Reveal
            delayMs={120}
            className="relative -mx-6 h-[220px] overflow-hidden rounded-none md:absolute md:inset-y-0 md:right-0 md:mx-0 md:h-full md:max-h-[520px] md:w-[46%] md:rounded-l-[32px]"
          >
            {/* The site's own hero art until the CMS sets one, not an empty panel (QA BUG-015). */}
            <Image
              src={page.heroImageUrl || "/images/hero/dog-cat.webp"}
              alt="About KUDLZ"
              fill
              priority
              sizes="(min-width: 768px) 52vw, 100vw"
              className="object-cover"
            />
          </Reveal>
        </div>
      </section>

      <div className="kudlz-container py-8 md:py-12">
        {/* ==============================================
            OUR STORY
           ============================================== */}
        {page.storySections.length > 0 && (
          <section>
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
                <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
                {page.storySectionTitle}
              </p>
              {page.storySectionSubtitle && (
                <p className="mt-3 text-[14.5px] leading-6 text-[#5c5d96]">
                  {page.storySectionSubtitle}
                </p>
              )}
            </Reveal>

            <div className="mt-6 flex flex-col gap-10 md:mt-8 md:gap-12">
              {page.storySections.map((s, i) => {
                const imageOnRight = i % 2 === 0

                if (!s.imageUrl) {
                  return (
                    <Reveal key={i} className="mx-auto w-full max-w-[720px]">
                      {s.title && (
                        <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[28px]">
                          {s.title}
                        </h2>
                      )}
                      <Paragraphs
                        text={s.body}
                        className="mt-3 whitespace-pre-line text-[15px] leading-7 text-[#484988] md:text-[16px] [&:not(:first-of-type)]:mt-3"
                      />
                    </Reveal>
                  )
                }

                return (
                  <Reveal
                    key={i}
                    className="grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-10"
                  >
                    <div
                      className={`relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-kudlz-surface ${
                        imageOnRight ? "md:order-2" : "md:order-1"
                      }`}
                    >
                      <Image
                        src={s.imageUrl}
                        alt={s.title || "KUDLZ"}
                        fill
                        loading="lazy"
                        sizes="(min-width: 768px) 45vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className={imageOnRight ? "md:order-1" : "md:order-2"}>
                      {s.title && (
                        <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[28px]">
                          {s.title}
                        </h2>
                      )}
                      <Paragraphs
                        text={s.body}
                        className="mt-3 whitespace-pre-line text-[15px] leading-7 text-[#484988] md:text-[16px] [&:not(:first-of-type)]:mt-3"
                      />
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </section>
        )}

        {/* ==============================================
            MISSION & VISION
           ============================================== */}
        {page.missionVisionItems.length > 0 && (
          <section className="mt-10 md:mt-14">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[32px]">
                {page.missionVisionSectionTitle}
              </h2>
              {page.missionVisionSectionSubtitle && (
                <p className="mt-3 text-[14.5px] leading-6 text-[#5c5d96]">
                  {page.missionVisionSectionSubtitle}
                </p>
              )}
            </Reveal>

            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
              {page.missionVisionItems.map((item, i) => {
                const Icon = MISSION_ICONS[i % MISSION_ICONS.length]
                return (
                  <Reveal key={item.title} delayMs={i * 90}>
                    <div className="h-full rounded-3xl border border-kudlz-border bg-white p-7 md:p-8">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-kudlz-surface text-[#5f6097]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-4 font-display text-[19px] font-semibold text-kudlz-primary">
                        {item.title}
                      </p>
                      <Paragraphs
                        text={item.body}
                        className="mt-2 whitespace-pre-line text-[14.5px] leading-6 text-[#5c5d96] [&:not(:first-of-type)]:mt-2"
                      />
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </section>
        )}

        {/* ==============================================
            PILLARS — "More Than a Pet Store"
           ============================================== */}
        {page.pillars.length > 0 && (
          <section className="mt-10 md:mt-14">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em] text-kudlz-primary md:text-[32px]">
                {page.pillarsSectionTitle}
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-5 md:gap-5">
              {page.pillars.map((pillar, i) => {
                const Icon = (pillar.icon && PILLAR_ICONS[pillar.icon]) || Sparkles
                return (
                  <Reveal key={pillar.title} delayMs={i * 60}>
                    <div className="h-full rounded-2xl border border-kudlz-border bg-white px-4 py-6 text-center transition-all duration-200 hover:border-[#c6c7da] hover:shadow-[0_10px_24px_rgba(28,30,108,0.07)]">
                      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-kudlz-surface text-[#5f6097]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-[16px] font-bold text-kudlz-primary">{pillar.title}</p>
                      {pillar.description && (
                        <p className="mt-1.5 text-[13px] leading-5 text-[#5c5d96]">
                          {pillar.description}
                        </p>
                      )}
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </section>
        )}

        {/* ==============================================
            CLOSING CTA
           ============================================== */}
        {page.closingTitle && (
          <Reveal>
            <section className="mt-10 overflow-hidden rounded-3xl bg-kudlz-primary px-8 py-10 text-center text-white md:mt-14 md:px-16 md:py-12">
              <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em] md:text-[32px]">
                {page.closingTitle}
              </h2>
              <Paragraphs
                text={page.closingBody}
                className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-white/75 md:text-[16px] [&:not(:first-of-type)]:mt-3"
              />
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {page.closingCtaPrimaryLabel && (
                  <Link
                    href={page.closingCtaPrimaryLink || "/products"}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-[14px] font-bold uppercase tracking-wide text-kudlz-primary transition-opacity hover:opacity-90"
                  >
                    {page.closingCtaPrimaryLabel}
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
            </section>
          </Reveal>
        )}

        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
