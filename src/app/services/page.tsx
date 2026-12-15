"use client"

/**
 * ============================================================
 * KUDLZ — SERVICES PAGE
 * ============================================================
 *
 * This page is intentionally frontend-driven for now.
 *
 * We are NOT connecting services to Medusa yet.
 *
 * Current functionality:
 * - Shows all available KUDLZ services
 * - Search services
 * - Filter by service category
 * - Select a service
 * - Shows what the service includes
 * - CTA buttons prepare us for the booking flow
 *
 * Later:
 * - Provider selection
 * - Date/time selection
 * - Pet selection
 * - Booking details
 * - Confirmation
 * - Backend integration
 */

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"

import {
  SERVICES,
  SERVICE_CATEGORIES,
  type Service,
  type ServiceCategory,
} from "@/lib/services"

import {
  getServicePage,
  getServiceCatalogItems,
  type StrapiServicePage,
  type StrapiServiceCatalogItem,
  type StrapiIconLabel,
} from "@/lib/strapi"

import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

import {
  Search,
  Heart,
  PawPrint,
  Shield,
  Users,
  Home,
  Scissors,
  ChevronRight,
} from "@/components/icons"

/**
 * ============================================================
 * TYPES & DATA
 * ============================================================
 *
 * The catalogue itself now comes from Strapi's Service Catalog Item
 * collection (getServiceCatalogItems), with the lib/services.ts SERVICES
 * array kept as the fallback for whenever that collection is empty — the
 * same "CMS is the override, not the baseline" pattern used by the
 * homepage's Services grid.
 *
 * "All" is a filter-chip state rather than a real category, so it is added
 * on top of the shared list instead of living inside it. Categories are
 * still the fixed set from lib/services.ts rather than derived from
 * whichever list is in use — the seeded catalogue items use exactly those
 * four category values, so deriving them dynamically would produce the same
 * list at the cost of complexity.
 */

type FilterCategory = "All" | ServiceCategory

const FILTERS: FilterCategory[] = ["All", ...SERVICE_CATEGORIES]

/**
 * The shape the render/filter logic below actually needs, regardless of
 * whether it came from Strapi or from the lib/services.ts fallback.
 */
interface CatalogEntry {
  id: string
  title: string
  description: string
  category: string
  startingPrice: number
  duration: string
  badge?: string
  features: string[]
  icon: string
  image?: string
  /** Where the "Book" button on this card sends the visitor. */
  link: string
}

const fromStrapiCatalogItem = (
  item: StrapiServiceCatalogItem
): CatalogEntry => ({
  id: item.id,
  title: item.title,
  description: item.description || item.shortDescription || "",
  category: item.category || "Care",
  startingPrice: item.startingPrice ?? 0,
  duration: item.duration || "",
  badge: item.badge,
  features: item.features ?? [],
  icon: item.icon || "",
  image: item.imageUrl,
  link: item.link || `/services/${item.id}`,
})

const fromLocalService = (service: Service): CatalogEntry => ({
  id: service.id,
  title: service.title,
  description: service.description,
  category: service.category,
  startingPrice: service.startingPrice,
  duration: service.duration,
  badge: service.badge,
  features: service.features,
  icon: service.icon,
  image: service.image,
  link: `/services/${service.id}`,
})

/**
 * ============================================================
 * ICON HELPER
 * ============================================================
 *
 * Icon names now arrive as free-form strings from Strapi rather than the
 * closed ServiceIcon union lib/services.ts used to guarantee, so lookup is
 * by name with a PawPrint fallback for anything unrecognized — the same
 * "unknown icon -> fallback" pattern used by the homepage's Services grid.
 * Covers both the catalogue icons (heart, walk, sitter, training, grooming,
 * boarding) and the trust-strip icons (shield, paw, heart).
 */

const ICON_MAP: Record<string, typeof Heart> = {
  heart: Heart,
  walk: PawPrint,
  sitter: PawPrint,
  training: Users,
  grooming: Scissors,
  boarding: Home,
  shield: Shield,
  paw: PawPrint,
}

function ServiceIcon({
  type,
  className = "h-6 w-6",
}: {
  type?: string
  className?: string
}) {
  const Icon = (type && ICON_MAP[type]) || PawPrint
  return <Icon className={className} aria-hidden="true" />
}

/**
 * ============================================================
 * PAGE
 * ============================================================
 */

/** Hardcoded fallback used whenever Strapi's Service Page has nothing seeded. */
const FALLBACK_TRUST_STRIP: StrapiIconLabel[] = [
  {
    icon: "shield",
    label: "Trusted professionals",
    sub: "Designed for verified providers",
  },
  {
    icon: "paw",
    label: "Pet-first care",
    sub: "Services centered around your pet",
  },
  { icon: "heart", label: "Easy booking", sub: "Choose a service and book a slot" },
]

export default function ServicesPage() {
  /**
   * Search entered by the user.
   */

  const [search, setSearch] = useState("")

  /**
   * Selected category.
   */

  const [selectedCategory, setSelectedCategory] =
    useState<FilterCategory>("All")

  /**
   * ==========================================================
   * STRAPI CONTENT
   * ==========================================================
   *
   * Client Component, so this fetches in an effect rather than awaiting at
   * the top of the function — matching the pattern already used by
   * components/home/Services.tsx. `null` means "still loading / Strapi had
   * nothing", so hardcoded copy renders immediately instead of holding a
   * blank page for a round trip, and is swapped out if Strapi answers.
   */

  const [servicePage, setServicePage] = useState<StrapiServicePage | null>(
    null
  )
  const [catalogItems, setCatalogItems] = useState<
    StrapiServiceCatalogItem[] | null
  >(null)

  useEffect(() => {
    let cancelled = false

    getServicePage()
      .then((data) => {
        if (!cancelled) setServicePage(data)
      })
      .catch(() => {
        if (!cancelled) setServicePage(null)
      })

    getServiceCatalogItems()
      .then((data) => {
        if (!cancelled) setCatalogItems(data)
      })
      .catch(() => {
        if (!cancelled) setCatalogItems([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  const catalog: CatalogEntry[] = useMemo(() => {
    if (catalogItems && catalogItems.length > 0) {
      return catalogItems.map(fromStrapiCatalogItem)
    }
    return SERVICES.map(fromLocalService)
  }, [catalogItems])

  const heroEyebrow = servicePage?.heroEyebrow || "Care beyond the cart"
  const heroTitle =
    servicePage?.heroTitle || "Trusted care for every part of pet life"
  const heroBody =
    servicePage?.heroBody ||
    "Find trusted professionals for health, walking, sitting, training and grooming, all in one place."
  const heroImageUrl =
    servicePage?.heroImageUrl || "/images/banners/app-promo-banner.webp"

  /*
   * introSubtitle/introTitle map onto the eyebrow/heading visual slots in
   * that order, not swapped — the seeded copy for introTitle ("What does
   * your pet need?") reads as the big heading and introSubtitle ("Explore
   * services") reads as the small uppercase kicker above it, matching this
   * page's existing layout exactly.
   */
  const introEyebrow = servicePage?.introSubtitle || "Explore services"
  const introHeading = servicePage?.introTitle || "What does your pet need?"
  const introBody =
    servicePage?.introBody ||
    "Choose a service to explore available care options and start a booking."
  const searchPlaceholder =
    servicePage?.searchPlaceholder || "Search vet, walking, training..."

  const trustStrip =
    servicePage?.trustStrip && servicePage.trustStrip.length > 0
      ? servicePage.trustStrip
      : FALLBACK_TRUST_STRIP

  const emptyStateTitle = servicePage?.emptyStateTitle || "No services found"
  const emptyStateBody =
    servicePage?.emptyStateBody ||
    "Try another search or choose a different service category."
  const clearFiltersLabel = servicePage?.clearFiltersLabel || "Clear filters"
  const bookButtonLabel = servicePage?.bookButtonLabel || "Book"

  /**
   * ==========================================================
   * FILTER SERVICES
   * ==========================================================
   */

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase()

    return catalog.filter((service) => {
      const matchesCategory =
        selectedCategory === "All" || service.category === selectedCategory

      const matchesSearch =
        !query ||
        service.title.toLowerCase().includes(query) ||
        service.description.toLowerCase().includes(query) ||
        service.category.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [catalog, search, selectedCategory])

  const faqs = servicePage?.faqs ?? []

  return (
    <main className="bg-kudlz-bg">
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: "Services", path: "/services" },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      {/* ======================================================
          PAGE HERO
         ====================================================== */}

      <section
        className="
          relative
          min-h-[360px]
          overflow-hidden
          border-b
          border-[#e2e3ec]
          bg-kudlz-surface
          md:min-h-[420px]
        "
      >
        {/* =====================================================
            BACKGROUND IMAGE
        ====================================================== */}

        <Image
          src={heroImageUrl}
          alt=""
          fill
          sizes="100vw"
          className="
            pointer-events-none
            select-none
            object-cover
            object-right
          "
          aria-hidden="true"
        />

        {/* =====================================================
            READABILITY OVERLAY

            Keeps the left side readable while allowing the
            phone/pet artwork to remain visible on the right.
        ====================================================== */}

        <div
          className="
            pointer-events-none
            absolute
            inset-0
            bg-[linear-gradient(90deg,rgba(242,243,248,0.98)_0%,rgba(242,243,248,0.94)_30%,rgba(242,243,248,0.78)_48%,rgba(242,243,248,0.34)_67%,rgba(242,243,248,0.05)_88%)]
          "
          aria-hidden="true"
        />

        {/* Slightly stronger overlay on small screens */}

        <div
          className="
            pointer-events-none
            absolute
            inset-0
            bg-white/15
            md:hidden
          "
          aria-hidden="true"
        />

        {/* =====================================================
            FOREGROUND CONTENT
        ====================================================== */}

        <div
          className="
            kudlz-container
            relative
            z-10
            flex
            min-h-[300px]
            items-center
            py-8
            md:min-h-[340px]
            md:py-10
          "
        >
          <div className="w-full max-w-[680px]">
            {/* Breadcrumb */}

            <div
              className="
                mb-4
                flex
                items-center
                gap-2
                text-[12px]
                text-[#7475a5]
              "
            >
              <Link href="/" className="transition-colors hover:text-kudlz-primary">
                Home
              </Link>

              <ChevronRight className="h-3 w-3" aria-hidden="true" />

              <span>Services</span>
            </div>

            <p
              className="
                text-[11px]
                font-bold
                uppercase
                tracking-[0.16em]
                text-[#7475a5]
              "
            >
              {heroEyebrow}
            </p>

            <h1
              className="
                kudlz-heading
                mt-2
                max-w-[650px]
                text-[36px]
                leading-[1.05]
                sm:text-[42px]
                md:text-[48px]
              "
            >
              {heroTitle}
            </h1>

            <p
              className="
                mt-4
                max-w-[600px]
                text-[14px]
                leading-6
                text-[#5d5e96]
                md:text-[15px]
              "
            >
              {heroBody}
            </p>
          </div>
        </div>
      </section>

      {/* ======================================================
          MAIN CONTENT
         ====================================================== */}

      <section className="kudlz-container py-6 md:py-8">
        {/* ====================================================
            INTRODUCTION
           ==================================================== */}

        <div
          className="
            flex
            flex-col
            gap-3

            md:flex-row
            md:items-end
            md:justify-between
          "
        >
          <div>
            <p
              className="
                text-[11px]
                font-bold
                uppercase
                tracking-[0.16em]

                text-[#8081ad]
              "
            >
              {introEyebrow}
            </p>

            <h2
              className="
                mt-1

                font-display
                text-[25px]
                font-semibold
                tracking-[-0.025em]

                text-kudlz-primary

                md:text-[30px]
              "
            >
              {introHeading}
            </h2>
          </div>

          <p
            className="
              max-w-[430px]

              text-[13px]
              leading-5

              text-[#6b6da0]
            "
          >
            {introBody}
          </p>
        </div>

        {/* ====================================================
            SEARCH
           ==================================================== */}

        <div className="mt-6">
          <label
            className="
              flex
              h-12
              w-full
              max-w-[560px]
              items-center
              gap-3

              rounded-[12px]

              border
              border-[#d6d6e4]

              bg-white

              px-4

              transition-colors

              focus-within:border-[#7c7daa]
            "
          >
            <Search
              className="
                h-4
                w-4
                shrink-0

                text-[#898ab3]
              "
              aria-hidden="true"
            />

            <span className="sr-only">Search services</span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              className="
                w-full

                bg-transparent

                text-[13px]

                text-[#252772]

                outline-none

                placeholder:text-[#9899bd]
              "
            />
          </label>
        </div>

        {/* ====================================================
            FILTERS
           ==================================================== */}

        <div
          className="
            mt-5

            flex
            gap-2

            overflow-x-auto
            pb-1

            no-scrollbar
          "
        >
          {FILTERS.map((filter) => {
            const active = selectedCategory === filter

            return (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedCategory(filter)}
                className={`
                  shrink-0

                  rounded-full

                  border

                  px-4
                  py-2

                  text-[12px]
                  font-semibold

                  transition-colors

                  ${
                    active
                      ? `
                        border-kudlz-primary
                        bg-kudlz-primary
                        text-white
                      `
                      : `
                        border-[#d7d7e5]
                        bg-white
                        text-[#595b94]

                        hover:border-[#a4a4c4]
                        hover:text-kudlz-primary
                      `
                  }
                `}
              >
                {filter}
              </button>
            )
          })}
        </div>

        {/* ====================================================
            SERVICE CARDS
           ==================================================== */}

        {filteredServices.length > 0 ? (
          <div
            className="
              mt-7

              grid
              grid-cols-1
              gap-5

              md:grid-cols-2

              xl:grid-cols-3
            "
          >
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="service-card 
                  group

                  flex
                  flex-col

                  rounded-[20px]

                  border
                  border-[#dddee9]

                  bg-white

                  p-5

                  shadow-[0_5px_18px_rgba(28,30,108,0.04)]

                  transition-all
                  duration-200

                  hover:-translate-y-1
                  hover:border-[#d3d3e2]
                  hover:shadow-[0_12px_30px_rgba(28,30,108,0.08)]

                  md:p-6
                "
              >
                {/* SERVICE IMAGE */}

                <div className="relative -mx-5 -mt-5 mb-5 h-[260px] overflow-hidden rounded-t-[20px] bg-[#f2f3f8] md:-mx-6 md:-mt-6">
                  {service.image ? (
                    <Image
                      src={service.image}
                      alt={service.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ServiceIcon
                        type={service.icon}
                        className="h-14 w-14 text-kudlz-primary/20"
                      />
                    </div>
                  )}
                </div>

                {/* TOP */}

                <div
                  className="
                    flex
                    items-start
                    justify-between
                    gap-4
                  "
                >
                  <div
                    className="
                      flex
                      h-12
                      w-12
                      shrink-0
                      items-center
                      justify-center

                      rounded-[14px]

                      bg-kudlz-surface

                      text-[#52548f]
                    "
                  >
                    <ServiceIcon type={service.icon} />
                  </div>

                  {service.badge && (
                    <span
                      className="
                        rounded-full

                        bg-[#f2f3f8]

                        px-2.5
                        py-1

                        text-[10px]
                        font-bold
                        uppercase
                        tracking-[0.08em]

                        text-[#7273a4]
                      "
                    >
                      {service.badge}
                    </span>
                  )}
                </div>

                {/* TITLE */}

                <p
                  className="
                    mt-5

                    text-[10px]
                    font-bold
                    uppercase
                    tracking-[0.12em]

                    text-[#8081ad]
                  "
                >
                  {service.category}
                </p>

                <h3
                  className="
                    mt-1

                    font-display
                    text-[20px]
                    font-semibold

                    text-[#171969]
                  "
                >
                  {service.title}
                </h3>

                {/* DESCRIPTION */}

                <p
                  className="
                    mt-2

                    min-h-[60px]

                    text-[13px]
                    leading-5

                    text-[#68699d]
                  "
                >
                  {service.description}
                </p>

                {/* FEATURES */}

                <div
                  className="
                    mt-5

                    space-y-2.5

                    border-t
                    border-[#f2f3f8]

                    pt-4
                  "
                >
                  {service.features.map((feature) => (
                    <div
                      key={feature}
                      className="
                          flex
                          items-start
                          gap-2
                        "
                    >
                      <Shield
                        className="
                            mt-[2px]
                            h-3.5
                            w-3.5
                            shrink-0

                            text-[#797aa8]
                          "
                        aria-hidden="true"
                      />

                      <span
                        className="
                            text-[12px]
                            leading-4

                            text-[#5e5f97]
                          "
                      >
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>

                {/* PRICE */}

                <div
                  className="
                    mt-6

                    flex
                    items-end
                    justify-between
                    gap-3
                  "
                >
                  <div>
                    <p
                      className="
                        text-[10px]
                        uppercase
                        tracking-[0.08em]

                        text-[#8d8eb6]
                      "
                    >
                      Starting from
                    </p>

                    <div
                      className="
                        mt-1

                        flex
                        items-baseline
                        gap-2
                      "
                    >
                      <span
                        className="
                          text-[18px]
                          font-bold

                          text-kudlz-primary
                        "
                      >
                        ₹{service.startingPrice}
                      </span>

                      <span
                        className="
                          text-[11px]

                          text-[#8182ad]
                        "
                      >
                        {service.duration}
                      </span>
                    </div>
                  </div>

                  {/* ===========================================
                      BOOK BUTTON

                      For Step 1 it selects the service through
                      the URL.

                      Step 2 will create this booking route.
                     =========================================== */}

                  <Link
                    href={service.link}
                    className="
                      inline-flex
                      h-10
                      items-center
                      justify-center
                      gap-1.5

                      rounded-[10px]

                      bg-kudlz-primary

                      px-4

                      text-[12px]
                      font-semibold

                      text-white

                      transition-colors

                      hover:bg-kudlz-dark
                    "
                  >
                    {bookButtonLabel}
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          /* ==================================================
             EMPTY SEARCH RESULT
             ================================================== */

          <div
            className="
              mt-8

              rounded-[18px]

              border
              border-dashed
              border-[#d4d4e3]

              bg-[#f2f3f8]

              px-5
              py-12

              text-center
            "
          >
            <PawPrint
              className="
                mx-auto
                h-7
                w-7

                text-[#9d9ec0]
              "
              aria-hidden="true"
            />

            <h3
              className="
                mt-3

                font-display
                text-[18px]
                font-semibold

                text-kudlz-primary
              "
            >
              {emptyStateTitle}
            </h3>

            <p
              className="
                mx-auto
                mt-1

                max-w-[360px]

                text-[12px]
                leading-5

                text-[#7677a6]
              "
            >
              {emptyStateBody}
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("")
                setSelectedCategory("All")
              }}
              className="
                mt-4

                text-[12px]
                font-semibold

                text-kudlz-dark

                hover:underline
              "
            >
              {clearFiltersLabel}
            </button>
          </div>
        )}

        {/* ====================================================
            TRUST MESSAGE
           ==================================================== */}

        <div
          className="
            mt-10

            grid
            gap-4

            rounded-[20px]

            border
            border-[#e0e0eb]

            bg-kudlz-surface

            p-5

            sm:grid-cols-3

            md:p-6
          "
        >
          {trustStrip.map((item, index) => (
            <div key={`${item.label}-${index}`} className="flex items-center gap-3">
              <ServiceIcon type={item.icon} className="h-5 w-5 text-[#5d5f96]" />

              <div>
                <p className="text-[12px] font-semibold text-[#1b1c6b]">
                  {item.label}
                </p>

                {item.sub && (
                  <p className="mt-0.5 text-[10px] text-[#797aa8]">{item.sub}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="kudlz-container">
        <FaqSection title={servicePage?.faqSectionTitle} faqs={faqs} />
      </section>
    </main>
  )
}

