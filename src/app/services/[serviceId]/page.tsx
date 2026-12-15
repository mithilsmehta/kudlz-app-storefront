"use client"

// h1-check: expected 3 (not-found, booking-confirmed and the booking form
// are separate returns and never render together)

/**
 * ============================================================
 * KUDLZ — SERVICE BOOKING PAGE
 * ============================================================
 *
 * FRONTEND-ONLY BOOKING FLOW FOR NOW
 *
 * Works without Medusa/backend:
 *
 * 1. Service is determined from URL
 * 2. User chooses provider
 * 3. User chooses date
 * 4. User chooses time
 * 5. User chooses pet
 * 6. User can add notes
 * 7. User reviews booking
 * 8. User confirms booking
 *
 * Later the mock arrays can be replaced with API data.
 */

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { findService } from "@/lib/services"
import { getServiceCatalogItems, getServicePage, type StrapiServiceCatalogItem, type StrapiServicePage } from "@/lib/strapi"
import { useActivePet } from "@/context/ActivePetContext"
import { petTypeLabel } from "@/lib/pets"

import {
  PawPrint,
  Heart,
  Shield,
  Users,
  ChevronRight,
  Check,
} from "@/components/icons"

/**
 * ============================================================
 * TYPES
 * ============================================================
 */

type Provider = {
  id: string
  name: string
  price: number
  speciality: string
  image: string
}

type Pet = {
  id: string
  name: string
  type: "Dog" | "Cat"
  image: string
}

/**
 * ============================================================
 * TEMPORARY PROVIDERS
 * ============================================================
 *
 * These are frontend demo providers. They carry no ratings, review counts
 * or years of experience: none of those can be real for a placeholder.
 *
 * Later:
 * GET /providers?service=...
 */

const PROVIDERS: Record<string, Provider[]> = {
  "vet-consultation": [
    {
      id: "vet-1",
      name: "Dr. Meera Sharma",
      price: 499,
      speciality: "General Veterinary Care",
      image:
        "https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "vet-2",
      name: "Dr. Arjun Rao",
      price: 599,
      speciality: "Nutrition & Preventive Care",
      image:
        "https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "vet-3",
      name: "Dr. Riya Mehta",
      price: 699,
      speciality: "Pet Wellness",
      image:
        "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=500&q=80",
    },
  ],

  "dog-walking": [
    {
      id: "walker-1",
      name: "Aarav",
      price: 299,
      speciality: "Daily Dog Walking",
      image:
        "https://images.unsplash.com/photo-1558788353-f76d92427f16?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "walker-2",
      name: "Kabir",
      price: 349,
      speciality: "Active & Large Dogs",
      image:
        "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=500&q=80",
    },
  ],

  "pet-sitting": [
    {
      id: "sitter-1",
      name: "Ananya",
      price: 699,
      speciality: "Dogs & Cats",
      image:
        "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "sitter-2",
      name: "Ishita",
      price: 749,
      speciality: "Home Pet Care",
      image:
        "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=500&q=80",
    },
  ],

  "dog-training": [
    {
      id: "trainer-1",
      name: "Rohan",
      price: 799,
      speciality: "Behavior & Obedience",
      image:
        "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "trainer-2",
      name: "Vikram",
      price: 899,
      speciality: "Puppy Training",
      image:
        "https://images.unsplash.com/photo-1558788353-f76d92427f16?auto=format&fit=crop&w=500&q=80",
    },
  ],

  "pet-grooming": [
    {
      id: "groomer-1",
      name: "Neha",
      price: 599,
      speciality: "Full Grooming",
      image:
        "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "groomer-2",
      name: "Priya",
      price: 649,
      speciality: "Coat & Hygiene Care",
      image:
        "https://images.unsplash.com/photo-1558788353-f76d92427f16?auto=format&fit=crop&w=500&q=80",
    },
  ],
  "pet-boarding": [
    {
      id: "host-1",
      name: "Aarti & Rohan",
      price: 899,
      speciality: "Home boarding, small dogs",
      image:
        "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "host-2",
      name: "Sameer",
      price: 1049,
      speciality: "Large breeds, fenced garden",
      image:
        "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=500&q=80",
    },
    {
      id: "host-3",
      name: "Divya",
      price: 949,
      speciality: "Cats only, quiet home",
      image:
        "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=500&q=80",
    },
  ],
}

/**
 * Shown only when nobody is signed in. A signed-in customer's real pets replace
 * these — booking a grooming slot for a demo dog named Bruno while your own
 * dog's profile sits one page away is exactly the kind of detail that makes a
 * booking flow feel fake.
 */
const DEMO_PETS: Pet[] = [
  {
    id: "bruno",
    name: "Bruno",
    type: "Dog",
    image:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=500&q=80",
  },
  {
    id: "milo",
    name: "Milo",
    type: "Cat",
    image:
      "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=500&q=80",
  },
]

/**
 * ============================================================
 * AVAILABLE DATES
 * ============================================================
 */

const DATES = [
  {
    value: "2026-09-05",
    day: "Sat",
    date: "5 Sep",
  },
  {
    value: "2026-09-06",
    day: "Sun",
    date: "6 Sep",
  },
  {
    value: "2026-09-07",
    day: "Mon",
    date: "7 Sep",
  },
  {
    value: "2026-09-08",
    day: "Tue",
    date: "8 Sep",
  },
  {
    value: "2026-09-09",
    day: "Wed",
    date: "9 Sep",
  },
]

const TIMES = [
  "09:00 AM",
  "10:30 AM",
  "12:00 PM",
  "02:00 PM",
  "04:30 PM",
  "06:00 PM",
]

/**
 * ============================================================
 * PAGE
 * ============================================================
 */

export default function ServiceBookingPage() {
  const params = useParams()

  /**
   * URL example:
   *
   * /services/vet-consultation
   *
   * serviceId = vet-consultation
   */

  const serviceId = params.serviceId as string

  const service = findService(serviceId)

  /*
   * The local `service` object above is the demo/fallback catalogue. Its
   * editorial fields (title/description/price/duration/badge) should track
   * whatever an editor sets in Strapi's Service Catalog Item, the same
   * source /services and the homepage grid already read — otherwise editing
   * a service in the CMS silently stops updating this, its own detail page.
   * Booking-specific data (providers/dates/times/demo pets) stays local; it
   * has no Strapi equivalent and isn't real yet.
   */
  const [catalogItem, setCatalogItem] = useState<StrapiServiceCatalogItem | null>(null)
  const [servicePage, setServicePage] = useState<StrapiServicePage | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([getServiceCatalogItems(), getServicePage()]).then(([items, page]) => {
      if (cancelled) return
      setCatalogItem(items.find((i) => i.id === serviceId) ?? null)
      setServicePage(page)
    })

    return () => {
      cancelled = true
    }
  }, [serviceId])

  const displayService = useMemo(() => {
    if (!service) return service
    if (!catalogItem) return service

    return {
      ...service,
      title: catalogItem.title || service.title,
      description: catalogItem.description || service.description,
      shortDescription: catalogItem.shortDescription || service.shortDescription,
      startingPrice: catalogItem.startingPrice ?? service.startingPrice,
      duration: catalogItem.duration || service.duration,
      badge: catalogItem.badge || service.badge,
    }
  }, [service, catalogItem])

  const providers = useMemo(() => PROVIDERS[serviceId] || [], [serviceId])

  /**
   * ==========================================================
   * BOOKING STATE
   * ==========================================================
   */

  /*
   * Seeded from the homepage's active pet so a customer who arrives from
   * "Recommended for Bruno" finds Bruno already selected here.
   */
  const { pets, activePet } = useActivePet()

  const [providerId, setProviderId] = useState("")
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [selectedPet, setSelectedPet] = useState("")
  const [notes, setNotes] = useState("")
  const [confirmed, setConfirmed] = useState(false)

  /**
   * Find the complete selected provider object.
   */

  const selectedProvider = providers.find(
    (provider) => provider.id === providerId,
  )

  /**
   * The pets this booking can be for.
   *
   * Real profiles when the customer is signed in and has any, the demo list
   * otherwise — the flow stays explorable for a signed-out visitor without
   * pretending a stranger's dog is theirs. Mapped to the local Pet shape rather
   * than used directly because this screen only needs a name, a species label
   * and a picture, and the API Pet carries far more.
   */
  const petOptions: Pet[] = useMemo(() => {
    if (pets.length === 0) return DEMO_PETS

    return pets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      type: petTypeLabel(pet.type) as Pet["type"],
      image: pet.avatar_url || DEMO_PETS[0].image,
    }))
  }, [pets])

  /*
   * Preselect the homepage's active pet, once. Guarded on selectedPet being
   * empty so this never overrides a choice the customer has already made on
   * this screen — pets load asynchronously, and without the guard a late
   * arrival would silently reset their selection.
   */
  useEffect(() => {
    if (selectedPet) return
    if (activePet && petOptions.some((pet) => pet.id === activePet.id)) {
      setSelectedPet(activePet.id)
    }
  }, [activePet, petOptions, selectedPet])

  /**
   * Selected pet object.
   */

  const selectedPetDetails = petOptions.find((pet) => pet.id === selectedPet)

  /**
   * Booking can only be confirmed after the required
   * selections have been made.
   */

  const canConfirm =
    Boolean(providerId) &&
    Boolean(selectedDate) &&
    Boolean(selectedTime) &&
    Boolean(selectedPet)

  /**
   * ==========================================================
   * UNKNOWN SERVICE
   * ==========================================================
   */

  if (!service) {
    return (
      <main className="bg-kudlz-bg">
        <div className="kudlz-container py-14 text-center">
          <PawPrint
            className="mx-auto h-8 w-8 text-[#8b8cb4]"
            aria-hidden="true"
          />

          <h1 className="kudlz-heading mt-4 text-3xl">Service not found</h1>

          <p className="mt-2 text-sm text-[#696b9e]">
            The service you&apos;re looking for isn&apos;t available.
          </p>

          <Link href="/services" className="kudlz-button-primary mt-6">
            View services
          </Link>
        </div>
      </main>
    )
  }

  /**
   * ==========================================================
   * CONFIRMATION SCREEN
   * ==========================================================
   */

  if (confirmed && selectedProvider && selectedPetDetails) {
    return (
      <main className="bg-kudlz-bg">
        <section className="kudlz-container py-8 md:py-10">
          <div
            className="
              mx-auto
              max-w-[680px]

              rounded-[24px]

              border
              border-[#dddde9]

              bg-white

              px-6
              py-10

              text-center

              shadow-[0_12px_35px_rgba(28,30,108,0.06)]

              md:px-10
            "
          >
            {/* SUCCESS ICON */}

            <div
              className="
                mx-auto

                flex
                h-16
                w-16
                items-center
                justify-center

                rounded-full

                bg-[#e8e8f0]

                text-[#464787]
              "
            >
              <Check className="h-7 w-7" aria-hidden="true" />
            </div>

            <p
              className="
                mt-5

                text-[11px]
                font-bold
                uppercase
                tracking-[0.16em]

                text-[#7475a5]
              "
            >
              Booking confirmed
            </p>

            <h1
              className="
                kudlz-heading

                mt-2

                text-[30px]

                md:text-[38px]
              "
            >
              You&apos;re all set!
            </h1>

            <p
              className="
                mx-auto
                mt-3

                max-w-[450px]

                text-[13px]
                leading-5

                text-[#696a9e]
              "
            >
              Your {displayService!.title.toLowerCase()} booking has been created
              successfully.
            </p>

            {/* BOOKING DETAILS */}

            <div
              className="
                mt-7

                rounded-[16px]

                border
                border-[#dfdfea]

                bg-[#f2f3f8]

                p-5

                text-left
              "
            >
              <div className="space-y-4">
                <SummaryRow label="Service" value={displayService!.title} />

                <SummaryRow label="Provider" value={selectedProvider.name} />

                <SummaryRow
                  label="Pet"
                  value={`${selectedPetDetails.name} · ${selectedPetDetails.type}`}
                />

                <SummaryRow label="Date" value={selectedDate} />

                <SummaryRow label="Time" value={selectedTime} />

                <SummaryRow
                  label="Amount"
                  value={`₹${selectedProvider.price}`}
                />
              </div>
            </div>

            <div
              className="
                mt-7

                flex
                flex-col
                justify-center
                gap-3

                sm:flex-row
              "
            >
              <Link href="/services" className="kudlz-button-secondary">
                Browse services
              </Link>

              <Link href="/profile" className="kudlz-button-primary">
                Go to account
              </Link>
            </div>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="bg-kudlz-bg">
      {/* ======================================================
          TOP / BREADCRUMB
         ====================================================== */}

      <section
        className="
          border-b
          border-[#e2e3ec]

          bg-[#f2f3f8]
        "
      >
        <div className="kudlz-container py-8 md:py-10">
          <div
            className="
              flex
              items-center
              gap-1.5

              text-[11px]

              text-[#7475a5]
            "
          >
            <Link href="/" className="hover:text-kudlz-primary">
              Home
            </Link>

            <ChevronRight className="h-3 w-3" aria-hidden="true" />

            <Link href="/services" className="hover:text-kudlz-primary">
              Services
            </Link>

            <ChevronRight className="h-3 w-3" aria-hidden="true" />

            <span>{displayService!.title}</span>
          </div>

          <div
            className="
              mt-5

              flex
              flex-col
              gap-5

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
                  tracking-[0.15em]

                  text-[#797aa8]
                "
              >
                Book a service
              </p>

              <h1
                className="
                  kudlz-heading

                  mt-1

                  text-[32px]

                  md:text-[42px]
                "
              >
                {displayService!.title}
              </h1>

              <p
                className="
                  mt-2

                  max-w-[570px]

                  text-[13px]
                  leading-5

                  text-[#65669b]
                "
              >
                {displayService!.description}
              </p>
            </div>

            <div
              className="
                rounded-[14px]

                border
                border-[#e0e0eb]

                bg-kudlz-surface

                px-5
                py-3
              "
            >
              <p className="text-[10px] text-[#7c7daa]">Starting from</p>

              <p className="mt-0.5 text-lg font-bold text-kudlz-primary">
                ₹{displayService!.startingPrice}
              </p>

              <p className="text-[10px] text-[#7c7daa]">{displayService!.duration}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          BOOKING CONTENT
         ====================================================== */}

      {/*
        GRID TRACKS ARE minmax(0, ...) ON PURPOSE — not the shorter
        `1fr 340px` this replaced.

        A track written `auto` or `1fr` keeps an automatic MINIMUM of
        min-content, and this booking column contains horizontal rails (the
        date strip below is `flex overflow-x-auto` over five `min-w-[82px]`
        buttons). A scroll container still reports a content-based min-content
        size — `overflow` only zeroes the automatic minimum of a flex/grid
        ITEM, not the intrinsic size it contributes to an ancestor — so that
        rail's 442px min-content inflated the column past the viewport and put
        the whole document into horizontal scroll at every phone width
        (320-430px), clipping the page rather than scrolling the rail.

        `minmax(0, ...)` drops the track's automatic minimum to zero, so the
        rail scrolls inside its own box as intended. The `min-w-0` on each
        item covers the same thing for the single-column stack.
      */}
      <section
        className="
          kudlz-container

          grid
          gap-8

          py-9

          grid-cols-[minmax(0,1fr)]

          lg:grid-cols-[minmax(0,1fr)_340px]
          lg:items-start

          md:py-12
        "
      >
        {/* ====================================================
            LEFT — BOOKING OPTIONS
           ==================================================== */}

        <div className="min-w-0 space-y-8">
          {/* ==================================================
              STEP 1 — PROVIDER
             ================================================== */}

          <BookingSection
            number="1"
            title="Choose a provider"
            description="Select who you'd like to book with."
          >
            <div
              className="
                grid
                grid-cols-1
                gap-3

                md:grid-cols-2
              "
            >
              {providers.map((provider) => {
                const active = providerId === provider.id

                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => setProviderId(provider.id)}
                    className={`
                      rounded-[16px]

                      border

                      p-4

                      text-left

                      transition-all

                      ${
                        active
                          ? `
                            border-[#545691]
                            bg-kudlz-surface
                            shadow-[0_5px_15px_rgba(34,36,112,0.06)]
                          `
                          : `
                            border-[#dedeea]
                            bg-white

                            hover:border-[#afafcb]
                          `
                      }
                    `}
                  >
                    <div className="flex items-start gap-3">
                      {/* PROVIDER IMAGE */}

                      <div
                        className="
                          relative

                          h-14
                          w-14
                          shrink-0
                          overflow-hidden

                          rounded-full

                          border
                          border-[#e0e0eb]

                          bg-[#f2f3f8]
                        "
                      >
                        <Image
                          src={provider.image}
                          alt={provider.name}
                          fill
                          loading="lazy"
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div
                          className="
                            flex
                            items-start
                            justify-between
                            gap-2
                          "
                        >
                          <div>
                            <h3
                              className="
                                text-[13px]
                                font-semibold

                                text-kudlz-primary
                              "
                            >
                              {provider.name}
                            </h3>

                            <p
                              className="
                                mt-0.5

                                text-[10px]

                                text-[#7576a6]
                              "
                            >
                              {provider.speciality}
                            </p>
                          </div>

                          {active && (
                            <Check
                              className="
                                h-4
                                w-4
                                shrink-0

                                text-[#4a4b8a]
                              "
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <p
                          className="
                            mt-3

                            text-[13px]
                            font-bold

                            text-kudlz-primary
                          "
                        >
                          ₹{provider.price}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </BookingSection>

          {/* ==================================================
              STEP 2 — DATE
             ================================================== */}

          <BookingSection
            number="2"
            title="Choose a date"
            description="Pick a day that works for you."
          >
            <div
              className="
                flex
                gap-2

                overflow-x-auto
                pb-1

                no-scrollbar
              "
            >
              {DATES.map((date) => {
                const active = selectedDate === date.value

                return (
                  <button
                    key={date.value}
                    type="button"
                    onClick={() => setSelectedDate(date.value)}
                    className={`
                      min-w-[82px]

                      rounded-[13px]

                      border

                      px-4
                      py-3

                      text-center

                      transition-colors

                      ${
                        active
                          ? `
                            border-kudlz-primary
                            bg-kudlz-primary
                            text-white
                          `
                          : `
                            border-[#dadae7]
                            bg-white
                            text-[#535490]

                            hover:border-[#a4a4c4]
                          `
                      }
                    `}
                  >
                    <span
                      className="
                        block

                        text-[10px]
                        font-medium
                      "
                    >
                      {date.day}
                    </span>

                    <span
                      className="
                        mt-1
                        block

                        text-[12px]
                        font-semibold
                      "
                    >
                      {date.date}
                    </span>
                  </button>
                )
              })}
            </div>
          </BookingSection>

          {/* ==================================================
              STEP 3 — TIME
             ================================================== */}

          <BookingSection
            number="3"
            title="Choose a time"
            description="Select an available time slot."
          >
            <div
              className="
                grid
                grid-cols-2
                gap-2

                sm:grid-cols-3
              "
            >
              {TIMES.map((time) => {
                const active = selectedTime === time

                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setSelectedTime(time)}
                    className={`
                      rounded-[11px]

                      border

                      px-3
                      py-3

                      text-[11px]
                      font-semibold

                      transition-colors

                      ${
                        active
                          ? `
                            border-kudlz-primary
                            bg-kudlz-surface
                            text-kudlz-primary
                          `
                          : `
                            border-[#dbdbe8]
                            bg-white
                            text-[#616299]

                            hover:border-[#a4a4c4]
                          `
                      }
                    `}
                  >
                    {time}
                  </button>
                )
              })}
            </div>
          </BookingSection>

          {/* ==================================================
              STEP 4 — PET
             ================================================== */}

          <BookingSection
            number="4"
            title="Who is this booking for?"
            description="Choose one of your pets."
          >
            <div
              className="
                grid
                grid-cols-1
                gap-3

                sm:grid-cols-2
              "
            >
              {petOptions.map((pet) => {
                const active = selectedPet === pet.id

                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => setSelectedPet(pet.id)}
                    className={`
                      flex
                      items-center
                      gap-3

                      rounded-[14px]

                      border

                      p-4

                      text-left

                      transition-colors

                      ${
                        active
                          ? `
                            border-[#545691]
                            bg-kudlz-surface
                          `
                          : `
                            border-[#dbdbe8]
                            bg-white

                            hover:border-[#a4a4c4]
                          `
                      }
                    `}
                  >
                    <div
                      className="
                        h-12
                        w-12
                        shrink-0
                        overflow-hidden

                        rounded-full

                        border
                        border-[#dadae7]

                        bg-[#f2f3f8]
                      "
                    >
                      {/*
                        A plain <img> on purpose, matching MyPets: a pet avatar
                        is uploaded by the customer and its host varies by
                        environment, so next/image would refuse URLs that are
                        perfectly valid.
                      */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pet.image}
                        alt={pet.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <span>
                      <span
                        className="
                          block

                          text-[13px]
                          font-semibold

                          text-kudlz-primary
                        "
                      >
                        {pet.name}
                      </span>

                      <span
                        className="
                          mt-0.5
                          block

                          text-[10px]

                          text-[#7778a7]
                        "
                      >
                        {pet.type}
                      </span>
                    </span>

                    {active && (
                      <Check
                        className="
                          ml-auto
                          h-4
                          w-4

                          text-[#4a4b8a]
                        "
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </BookingSection>

          {/* ==================================================
              STEP 5 — NOTES
             ================================================== */}

          <BookingSection
            number="5"
            title="Anything we should know?"
            description="Add optional instructions for the provider."
          >
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={5}
              maxLength={500}
              placeholder="Tell the provider about your pet's routine, behavior, allergies or anything else that may help..."
              className="
                w-full

                resize-none

                rounded-[13px]

                border
                border-[#d9d9e6]

                bg-white

                p-4

                text-[12px]
                leading-5

                text-[#414384]

                outline-none

                placeholder:text-[#a0a1c2]

                focus:border-[#8182ad]
              "
            />

            <p
              className="
                mt-1

                text-right
                text-[10px]

                text-[#9696bb]
              "
            >
              {notes.length}/500
            </p>
          </BookingSection>
        </div>

        {/* ====================================================
            RIGHT — BOOKING SUMMARY
           ==================================================== */}

        <aside
          className="
            min-w-0

            rounded-[20px]

            border
            border-[#dbdbe8]

            bg-white

            p-5

            shadow-[0_8px_25px_rgba(28,30,108,0.05)]

            lg:sticky
            lg:top-24
          "
        >
          <p
            className="
              text-[10px]
              font-bold
              uppercase
              tracking-[0.14em]

              text-[#7c7eab]
            "
          >
            Your booking
          </p>

          <h2
            className="
              mt-1

              font-display
              text-[20px]
              font-semibold

              text-kudlz-primary
            "
          >
            Booking summary
          </h2>

          <div
            className="
              mt-5

              space-y-4

              border-y
              border-[#f2f3f8]

              py-5
            "
          >
            <SummaryRow label="Service" value={displayService!.title} />

            <SummaryRow
              label="Provider"
              value={selectedProvider?.name || "Not selected"}
            />

            <SummaryRow label="Date" value={selectedDate || "Not selected"} />

            <SummaryRow label="Time" value={selectedTime || "Not selected"} />

            <SummaryRow
              label="Pet"
              value={selectedPetDetails?.name || "Not selected"}
            />
          </div>

          {/* PRICE */}

          <div
            className="
              mt-5

              flex
              items-center
              justify-between
            "
          >
            <span
              className="
                text-[12px]

                text-[#63649a]
              "
            >
              Total
            </span>

            <span
              className="
                text-[20px]
                font-bold

                text-kudlz-primary
              "
            >
              ₹{selectedProvider?.price ?? displayService!.startingPrice}
            </span>
          </div>

          {/* CONFIRM */}

          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              if (canConfirm) {
                setConfirmed(true)
              }
            }}
            className="
              mt-5

              flex
              h-11
              w-full
              items-center
              justify-center

              rounded-[11px]

              bg-kudlz-primary

              text-[12px]
              font-semibold

              text-white

              transition-colors

              hover:bg-kudlz-dark

              disabled:cursor-not-allowed
              disabled:bg-[#c8c8db]
            "
          >
            Confirm booking
          </button>

          {!canConfirm && (
            <p
              className="
                mt-3

                text-center
                text-[10px]
                leading-4

                text-[#898ab3]
              "
            >
              Choose a provider, date, time and pet to continue.
            </p>
          )}

          {/* TRUST */}

          <div
            className="
              mt-5

              flex
              items-start
              gap-2

              rounded-[11px]

              bg-kudlz-surface

              p-3
            "
          >
            <Shield
              className="
                mt-0.5
                h-4
                w-4
                shrink-0

                text-[#5f6097]
              "
              aria-hidden="true"
            />

            <p
              className="
                text-[10px]
                leading-4

                text-[#66679c]
              "
            >
              {servicePage?.bookingTrustNote ||
                "Every provider is verified before joining KUDLZ. You'll see full details before confirming your booking."}
            </p>
          </div>
        </aside>
      </section>
    </main>
  )
}

/**
 * ============================================================
 * REUSABLE BOOKING SECTION
 * ============================================================
 */

function BookingSection({
  number,
  title,
  description,
  children,
}: {
  number: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="flex items-start gap-3">
        <span
          className="
            flex
            h-7
            w-7
            shrink-0
            items-center
            justify-center

            rounded-full

            bg-kudlz-primary

            text-[11px]
            font-bold

            text-white
          "
        >
          {number}
        </span>

        <div>
          <h2
            className="
              font-display
              text-[18px]
              font-semibold

              text-kudlz-primary
            "
          >
            {title}
          </h2>

          <p
            className="
              mt-0.5

              text-[11px]

              text-[#7879a8]
            "
          >
            {description}
          </p>
        </div>
      </div>

      <div className="mt-4">{children}</div>
    </section>
  )
}

/**
 * ============================================================
 * SUMMARY ROW
 * ============================================================
 */

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="
        flex
        items-start
        justify-between
        gap-4
      "
    >
      <span
        className="
          text-[11px]

          text-[#7f80ac]
        "
      >
        {label}
      </span>

      <span
        className="
          max-w-[190px]

          text-right
          text-[11px]
          font-semibold

          text-[#393b7f]
        "
      >
        {value}
      </span>
    </div>
  )
}
