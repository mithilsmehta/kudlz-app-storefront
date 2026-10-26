/**
 * The service catalogue — one source for /services, /services/[serviceId] and
 * the homepage services grid.
 *
 * It previously lived as two near-identical arrays: a full one in
 * app/services/page.tsx and a trimmed copy in app/services/[serviceId]/page.tsx.
 * They had already drifted (the listing and the booking page described the same
 * service differently), and adding a third copy for the homepage would have made
 * that worse. Consolidating also means a homepage card can never link to a
 * serviceId the booking page does not know about — the previous arrangement had
 * nothing preventing that but care.
 *
 * Still frontend data, not Medusa. When services move to the backend, this file
 * becomes the shape its fetch returns, and no component needs rewriting.
 */

/**
 * SERVICE BOOKING IS PHASE 2 AND SWITCHED OFF.
 *
 * The booking flow has no backend yet (it "confirms" without saving anything)
 * and no real providers, so while this is false /services and
 * /services/[serviceId] return not-found (app/services/layout.tsx) and every
 * link into them is hidden. Flip to true once real providers and a booking
 * endpoint exist.
 */
export const SERVICES_ENABLED = false

/** True for a link into the (currently hidden) service booking pages. */
export const isServicesHref = (href?: string | null): boolean =>
  !!href && /^\/services(\/|\?|#|$)/.test(href)

export type ServiceCategory = "Health" | "Care" | "Training" | "Grooming"

export type ServiceIcon =
  | "heart"
  | "walk"
  | "sitter"
  | "training"
  | "grooming"
  | "boarding"

export interface Service {
  id: string
  title: string
  description: string
  /** The shorter line used on the homepage grid, where space is tighter. */
  shortDescription: string
  category: ServiceCategory
  startingPrice: number
  duration: string
  badge?: string
  features: string[]
  icon: ServiceIcon
  image: string
}

export const SERVICES: Service[] = [
  {
    id: "vet-consultation",
    title: "Vet Consultation",
    description:
      "Get professional guidance for your pet's health, nutrition and everyday wellness.",
    shortDescription:
      "Talk to a qualified vet about health, diet or a worry you can't shake.",
    category: "Health",
    startingPrice: 499,
    duration: "30 min",
    features: [
      "Qualified veterinary professionals",
      "Health and wellness guidance",
      "Follow-up recommendations",
    ],
    icon: "heart",
    image:
      "https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "dog-walking",
    title: "Dog Walking",
    description:
      "Trusted walkers to give your dog the exercise, attention and outdoor time they need.",
    shortDescription:
      "Verified walkers, flexible slots and an update when the walk is done.",
    category: "Care",
    startingPrice: 299,
    duration: "30–60 min",
    features: [
      "Verified pet walkers",
      "Flexible time slots",
      "Walk completion updates",
    ],
    icon: "walk",
    image:
      "https://images.unsplash.com/photo-1558788353-f76d92427f16?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "pet-grooming",
    title: "Pet Grooming",
    description:
      "Comfortable grooming sessions designed to keep your pet clean, healthy and cared for.",
    shortDescription:
      "Bath, coat and hygiene care from groomers used to nervous animals.",
    category: "Grooming",
    startingPrice: 599,
    duration: "60–90 min",
    features: [
      "Bath and grooming",
      "Coat and hygiene care",
      "Pet-friendly handling",
    ],
    icon: "grooming",
    image:
      "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "dog-training",
    title: "Dog Training",
    description:
      "Work with experienced trainers on behaviour, basic commands and everyday skills.",
    shortDescription:
      "Behaviour and basic skills, with a plan built around your dog.",
    category: "Training",
    startingPrice: 799,
    duration: "45–60 min",
    features: [
      "Experienced trainers",
      "Behaviour-focused sessions",
      "Personalised training plan",
    ],
    icon: "training",
    image:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "pet-sitting",
    title: "Pet Sitting",
    description:
      "Reliable care for your companion while you're away, with attention to their regular routine.",
    shortDescription:
      "In-home care that keeps your pet's routine intact while you travel.",
    category: "Care",
    startingPrice: 699,
    duration: "Flexible",
    features: [
      "At-home pet care",
      "Feeding and routine support",
      "Regular care updates",
    ],
    icon: "sitter",
    image:
      "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=900&q=80",
  },
  {
    /*
     * Distinct from pet sitting: sitting happens in the owner's home, boarding
     * happens in the host's. Different price, different providers, and pet
     * parents search for them by different words — merging them would hide one
     * of the two from anyone looking for it.
     */
    id: "pet-boarding",
    title: "Pet Boarding",
    description:
      "Overnight stays in a vetted host's home, with daily updates and a routine close to your own.",
    shortDescription:
      "Overnight stays with vetted hosts, and photo updates every day.",
    category: "Care",
    startingPrice: 899,
    duration: "Per night",
    badge: "New",
    features: [
      "Home-style boarding, not kennels",
      "Daily photo and activity updates",
      "Meet the host before you book",
    ],
    icon: "boarding",
    image:
      "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=900&q=80",
  },
]

export const findService = (id: string): Service | undefined =>
  SERVICES.find((service) => service.id === id)

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "Health",
  "Care",
  "Training",
  "Grooming",
]
