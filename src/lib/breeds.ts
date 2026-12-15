/**
 * ============================================================
 * KUDLZ — BREED REGISTRY
 * ============================================================
 *
 * ONE source of truth for every breed the storefront knows about.
 *
 * Before this module, breed data lived in four places that had each drifted:
 *
 *   - lib/homeContent.ts BREEDS      (9 dogs, slug + name) — the /products filter
 *   - lib/dogProducts.ts NAMED_BREEDS (11 names, no slugs) — the dog page strip
 *   - lib/catProducts.ts NAMED_BREEDS (4 names, no slugs)  — the cat page picker
 *   - a BREED_IMAGES map inside components/home/ShopByBreed.tsx
 *
 * Nothing reconciled them, and the drift was load-bearing: the catalogue tags
 * Labrador products `labrador-retriever` while BREEDS called the same breed
 * `labrador`, so /products?breed=labrador matched zero of the eight Labrador
 * products in the store. `matchTags` below is what fixes that — every spelling
 * the catalogue actually uses is listed against the breed, so a rename in the
 * catalogue is a one-line change here instead of a silently empty page.
 *
 * Strapi can override the presentational fields of any breed (see
 * getShopByBreedPage() in lib/strapi.ts). It cannot override `matchTags`,
 * `keywords` or `sizeClass` — those describe the CATALOGUE, not the page, and
 * an editor changing them in the CMS would break product matching without any
 * visible cause.
 */

import { slugify } from "@/lib/slugify"

export type BreedSpecies = "dog" | "cat"

/**
 * Size class, used for tier-2 product matching.
 *
 * The catalogue tags size onto the same `metadata.breeds` field it uses for
 * real breeds ("maxi", "large-breed", "medium-breeds", "mini", ...), so a
 * Golden Retriever page can honestly surface large-breed food even when no
 * product carries the Golden Retriever tag itself.
 */
export type BreedSize = "small" | "medium" | "large"

/** The product rails a breed page can show, in the order they render. */
export type BreedSectionKey =
  | "food"
  | "treats"
  | "supplements"
  | "grooming"
  | "toys"
  | "accessories"
  | "fashion"

export interface BreedHealthNote {
  title: string
  body: string
}

export interface BreedProfile {
  slug: string
  name: string
  species: BreedSpecies
  /** One line under the name on the directory tile. */
  tagline: string
  sizeClass: BreedSize
  heroTitle: string
  heroBody: string
  /** Local image under public/images/breeds, or undefined — the UI falls back to a tinted monogram tile. */
  imageUrl?: string
  /** Short factual characteristics shown as chips in the hero. */
  traits: string[]
  /** "What to watch for" cards. Care guidance, never a medical claim about a product. */
  healthFocus: BreedHealthNote[]
  /** Every spelling this breed carries in Medusa `metadata.breeds`. */
  matchTags: string[]
  /** Words that identify the breed inside a product title. */
  keywords: string[]
  /** Brands the catalogue actually stocks for this breed's section. Verified against the live catalogue. */
  brands: string[]
  sections: BreedSectionKey[]
}

/**
 * Size tags as the catalogue spells them, including the plurals and the
 * Royal Canin size words ("mini"/"maxi") the import left in the breed field.
 */
export const SIZE_TAGS: Record<BreedSize, string[]> = {
  small: ["mini", "mini-adult", "small-breed", "small-breeds", "light-weight-care"],
  medium: ["medium-breeds", "medium-breed"],
  large: ["maxi", "large-breed", "large-breeds", "larger-breeds"],
}

const DOGS: BreedProfile[] = [
  {
    slug: "golden-retriever",
    name: "Golden Retriever",
    species: "dog",
    tagline: "Gentle, active, heavy shedder",
    sizeClass: "large",
    heroTitle: "Built for the Golden Retriever's big appetite and bigger coat",
    heroBody:
      "Goldens are large, food-motivated and famously heavy shedders. That combination puts three things at the center of their shopping list: a large-breed formula with controlled calories, joint support through the years they stay boisterous, and a coat routine that keeps the double coat from taking over your home.",
    imageUrl: "/images/breeds/golden-retriever.webp",
    traits: ["Large breed", "25-34 kg", "Double coat", "High energy"],
    healthFocus: [
      {
        title: "Hips and elbows",
        body: "Large, fast-growing breeds carry a higher risk of hip and elbow dysplasia. Controlled growth in the first year and steady joint support later are what vets usually focus on.",
      },
      {
        title: "Weight gain",
        body: "Goldens will happily eat past satisfaction. Measured portions and calorie-aware food matter more for this breed than for most.",
      },
      {
        title: "Coat and skin",
        body: "A dense double coat sheds year-round and blows out seasonally. Regular brushing and omega-rich nutrition keep shedding and skin irritation manageable.",
      },
    ],
    matchTags: ["golden-retriever", "golden-retriver"],
    keywords: ["golden retriever", "golden retriver"],
    brands: ["Royal Canin", "Drools", "Farmina"],
    sections: ["food", "treats", "supplements", "grooming", "toys", "accessories"],
  },
  {
    slug: "labrador",
    name: "Labrador",
    species: "dog",
    tagline: "India's favorite family dog",
    sizeClass: "large",
    heroTitle: "Everything for the Labrador's appetite, joints and energy",
    heroBody:
      "The Labrador is the most-owned dog in urban India, and the breed most likely to be overweight. A Labrador's shelf is built around portion-controlled large-breed nutrition, joint care that starts early, and chews sturdy enough to survive a Lab's jaw.",
    imageUrl: "/images/breeds/labrador-retriever.webp",
    traits: ["Large breed", "25-36 kg", "Short dense coat", "High energy"],
    healthFocus: [
      {
        title: "Weight management",
        body: "Labradors are genetically predisposed to a bigger appetite than they need. Weight is the single biggest lever on a Lab's long-term joint health.",
      },
      {
        title: "Joint health",
        body: "Hip and elbow dysplasia are common in the breed. Large-breed puppy formulas control growth rate for exactly this reason.",
      },
      {
        title: "Ears",
        body: "Drop ears plus a love of water make routine ear checks and drying after swims part of normal Labrador care.",
      },
    ],
    matchTags: ["labrador", "labrador-retriever", "lab"],
    keywords: ["labrador"],
    brands: ["Royal Canin", "Drools", "Pedigree"],
    sections: ["food", "treats", "supplements", "grooming", "toys", "accessories"],
  },
  {
    slug: "german-shepherd",
    name: "German Shepherd",
    species: "dog",
    tagline: "Working breed, sensitive stomach",
    sizeClass: "large",
    heroTitle: "Nutrition and care for a working dog's build",
    heroBody:
      "German Shepherds pair serious working-dog energy with a famously sensitive digestive system and a back end that needs looking after. Highly digestible protein, joint support, and enrichment that actually occupies a thinking breed are the three things worth getting right.",
    imageUrl: "/images/breeds/german-shepherd.webp",
    traits: ["Large breed", "22-40 kg", "Double coat", "Very high energy"],
    healthFocus: [
      {
        title: "Digestive sensitivity",
        body: "The breed is prone to a delicate gut. Highly digestible formulas and a slow transition between foods make a visible difference.",
      },
      {
        title: "Hips and spine",
        body: "Hip dysplasia and degenerative myelopathy are documented in the breed. Keeping weight down and joints supported is preventive care, not treatment.",
      },
      {
        title: "Mental work",
        body: "An under-occupied Shepherd invents its own job. Puzzle feeders and problem-solving toys are as much a health need as a toy.",
      },
    ],
    matchTags: ["german-shepherd", "german-shephered"],
    keywords: ["german shepherd", "german shepherd", "gsd"],
    brands: ["Royal Canin", "Drools", "Orijen"],
    sections: ["food", "treats", "supplements", "grooming", "toys", "accessories"],
  },
  {
    slug: "beagle",
    name: "Beagle",
    species: "dog",
    tagline: "Nose-led, food-driven, needs enrichment",
    sizeClass: "medium",
    heroTitle: "For a nose that never switches off",
    heroBody:
      "Beagles are scent hounds first and pets second, which shapes everything: they are led by their nose, motivated almost entirely by food, and prone to putting on weight because of it. Scent games, portioned treats and calorie-aware food do more for a Beagle than any other category.",
    imageUrl: "/images/breeds/beagle.webp",
    traits: ["Medium breed", "9-11 kg", "Short coat", "High energy"],
    healthFocus: [
      {
        title: "Weight gain",
        body: "Beagles are among the breeds most prone to obesity, largely because they will never turn food down. Training treats should come out of the daily ration, not on top of it.",
      },
      {
        title: "Ears",
        body: "Long drop ears hold moisture and warmth. Routine checks and cleaning prevent most ear infections in the breed.",
      },
      {
        title: "Enrichment",
        body: "A bored Beagle bays and escapes. Snuffle mats and scent work tire this breed faster than a walk does.",
      },
    ],
    matchTags: ["beagle"],
    keywords: ["beagle"],
    brands: ["Drools", "Pedigree", "JerHigh"],
    sections: ["food", "treats", "supplements", "grooming", "toys", "accessories"],
  },
  {
    slug: "shih-tzu",
    name: "Shih Tzu",
    species: "dog",
    tagline: "Long coat, daily grooming, small portions",
    sizeClass: "small",
    heroTitle: "A coat that needs a routine, not a rescue",
    heroBody:
      "The Shih Tzu's long double coat is the whole job. Daily brushing, eye cleaning and a small-breed diet keep the coat mat-free and the face comfortable, and make the difference between a manageable grooming routine and an emergency shave-down.",
    imageUrl: "/images/breeds/shih-tzu.webp",
    traits: ["Small breed", "4-7 kg", "Long double coat", "Low-moderate energy"],
    healthFocus: [
      {
        title: "Coat maintenance",
        body: "A long double coat mats quickly, especially behind the ears and under the legs. Daily brushing beats weekly detangling.",
      },
      {
        title: "Eyes",
        body: "Large, prominent eyes sit close to the coat and are prone to irritation. Keep the face trimmed and the eye area clean and dry.",
      },
      {
        title: "Breathing",
        body: "The Shih Tzu is a mildly brachycephalic breed: the same heat and exertion cautions apply, in gentler form.",
      },
    ],
    matchTags: ["shih-tzu"],
    keywords: ["shih tzu", "shihtzu"],
    brands: ["Royal Canin", "Drools"],
    sections: ["food", "treats", "grooming", "toys", "accessories", "fashion"],
  },
  {
    slug: "rottweiler",
    name: "Rottweiler",
    species: "dog",
    tagline: "Powerful build, heavy chewer",
    sizeClass: "large",
    heroTitle: "For a giant frame and a serious jaw",
    heroBody:
      "Rottweilers carry a lot of weight on their joints and destroy anything less than a genuinely tough chew. Controlled-growth puppy nutrition, sustained joint support and chew-proof gear are the categories that earn their place.",
    /* The portrait framing — the original is landscape with the head against the top edge. */
    imageUrl: "/images/breeds/rottweiler.webp",
    traits: ["Large breed", "35-60 kg", "Short coat", "Moderate-high energy"],
    healthFocus: [
      {
        title: "Controlled growth",
        body: "Giant-breed puppies fed for maximum growth develop joint problems. Large-breed puppy formulas are formulated to slow that down deliberately.",
      },
      {
        title: "Joints",
        body: "Hip and elbow dysplasia risk is high in the breed, and every extra kilo compounds it.",
      },
      {
        title: "Heart",
        body: "The breed has a documented predisposition to certain cardiac conditions: worth raising at annual vet checks.",
      },
    ],
    matchTags: ["rottweiler"],
    keywords: ["rottweiler"],
    brands: ["Royal Canin", "Orijen", "Gnawlers"],
    sections: ["food", "treats", "supplements", "toys", "accessories"],
  },
  {
    slug: "boxer",
    name: "Boxer",
    species: "dog",
    tagline: "Athletic, playful, heat-sensitive",
    sizeClass: "large",
    heroTitle: "Fuel for an athlete that never sits down",
    heroBody:
      "Boxers stay puppyish for years and burn through energy accordingly. High-quality protein, durable toys that survive a boxer's play style, and heat-aware gear for Indian weather are what this breed's list is built on.",
    imageUrl: "/images/breeds/boxer.webp",
    traits: ["Large breed", "25-32 kg", "Short coat", "Very high energy"],
    healthFocus: [
      {
        title: "Heat tolerance",
        body: "A short muzzle and a short coat make Boxers poor at handling heat. Exercise early and late, never in the afternoon.",
      },
      {
        title: "Heart",
        body: "Boxer cardiomyopathy is well documented in the breed. Annual cardiac checks are standard advice from vets.",
      },
      {
        title: "Skin",
        body: "A thin, short coat offers little protection: skin lumps, allergies and sunburn on pale patches are worth watching.",
      },
    ],
    matchTags: ["boxer"],
    keywords: ["boxer"],
    brands: ["Royal Canin", "Drools", "Gnawlers"],
    sections: ["food", "treats", "supplements", "toys", "accessories"],
  },
  {
    slug: "indie",
    name: "Indie / Desi",
    species: "dog",
    tagline: "Hardy, adaptable, India's own",
    sizeClass: "medium",
    heroTitle: "Built for this climate already",
    heroBody:
      "Indian street-origin dogs are among the hardiest you can adopt: naturally adapted to the climate, generally free of the inherited conditions that follow pedigree breeds, and thriving on straightforward, balanced nutrition rather than anything specialized.",
    imageUrl: "/images/breeds/indie-desi.webp",
    traits: ["Medium breed", "15-25 kg", "Short coat", "Moderate-high energy"],
    healthFocus: [
      {
        title: "Preventive basics",
        body: "Fewer inherited problems than pedigree breeds, so routine care (deworming, tick and flea control, vaccination) is where the attention goes.",
      },
      {
        title: "Ticks and fleas",
        body: "Outdoor-adapted dogs pick up more parasites. A year-round prevention routine matters more than any supplement.",
      },
      {
        title: "Balanced nutrition",
        body: "No breed-specific formula needed: a complete, balanced adult food suits most Indies well.",
      },
    ],
    matchTags: ["indie", "indian-pariah", "desi"],
    keywords: ["indie"],
    brands: ["Drools", "Pedigree", "Chappi"],
    sections: ["food", "treats", "supplements", "grooming", "toys", "accessories"],
  },
]

const CATS: BreedProfile[] = [
  {
    slug: "persian",
    name: "Persian Cat",
    species: "cat",
    tagline: "Long coat, flat face, indoor cat",
    sizeClass: "medium",
    heroTitle: "Daily coat care and a bowl a flat face can use",
    heroBody:
      "Persians need more day-to-day maintenance than any other popular cat. A long coat mats without daily brushing, a flat face struggles with standard kibble shapes and deep bowls, and tear staining is a routine part of the grooming kit.",
    imageUrl: "/images/breeds/persian.webp",
    traits: ["Medium", "3-5.5 kg", "Long coat", "Low energy"],
    healthFocus: [
      {
        title: "Coat matting",
        body: "A long, dense coat mats fast: daily brushing is the breed's single biggest care requirement, and hairball control follows from it.",
      },
      {
        title: "Flat face",
        body: "Brachycephalic cats pick up food differently. Kibble shape and shallow, wide bowls genuinely help.",
      },
      {
        title: "Eyes",
        body: "Tear overflow and staining are common. Gentle daily cleaning of the eye area keeps the skin underneath healthy.",
      },
    ],
    matchTags: ["persian", "persian-adult-cat"],
    keywords: ["persian"],
    brands: ["Royal Canin", "Bellotta"],
    sections: ["food", "treats", "grooming", "toys", "accessories"],
  },
  {
    slug: "british-shorthair",
    name: "British Shorthair",
    species: "cat",
    tagline: "Stocky, calm, weight-watch",
    sizeClass: "medium",
    heroTitle: "For a calm cat that gains weight quietly",
    heroBody:
      "British Shorthairs are placid, dense-coated and notably prone to putting on weight, a combination that makes portion-aware food and play that actually gets them moving the two things worth investing in.",
    imageUrl: "/images/breeds/british-shorthair.webp",
    traits: ["Medium", "4-8 kg", "Dense short coat", "Low energy"],
    healthFocus: [
      {
        title: "Weight",
        body: "A famously laid-back cat with a solid build gains weight easily. Measured portions and interactive play matter.",
      },
      {
        title: "Coat density",
        body: "The plush coat is short but very dense: weekly brushing keeps shedding and hairballs down.",
      },
      {
        title: "Heart",
        body: "The breed has a documented predisposition to hypertrophic cardiomyopathy; worth mentioning at annual checks.",
      },
    ],
    matchTags: ["british-shorthair"],
    keywords: ["british shorthair"],
    brands: ["Royal Canin", "Drools"],
    sections: ["food", "treats", "grooming", "toys", "accessories"],
  },
  {
    slug: "maine-coon",
    name: "Maine Coon",
    species: "cat",
    tagline: "Largest domestic cat, big appetite",
    sizeClass: "large",
    heroTitle: "Everything scaled up for the biggest cat in the room",
    heroBody:
      "Maine Coons grow for up to four years and reach twice the size of an average cat, which changes the practical things: larger litter trays, sturdier scratching posts, more food, and a semi-long coat that needs regular attention.",
    imageUrl: "/images/breeds/maine-coon.webp",
    traits: ["Large", "5-11 kg", "Semi-long coat", "Moderate energy"],
    healthFocus: [
      {
        title: "Joints and size",
        body: "A big frame with a long growth period means joint health and a steady growth rate are worth attention.",
      },
      {
        title: "Coat",
        body: "A semi-long, water-resistant coat needs brushing two or three times a week to prevent mats and hairballs.",
      },
      {
        title: "Heart",
        body: "Hypertrophic cardiomyopathy is documented in the breed: a known screening item for Maine Coon owners.",
      },
    ],
    matchTags: ["maine-coon"],
    keywords: ["maine coon"],
    brands: ["Royal Canin", "Bellotta"],
    sections: ["food", "treats", "grooming", "toys", "accessories"],
  },
  {
    slug: "bengal",
    name: "Bengal",
    species: "cat",
    tagline: "Athletic, vocal, needs climbing",
    sizeClass: "medium",
    heroTitle: "Built for a cat that behaves like a small leopard",
    heroBody:
      "Bengals are the most active cat most owners will ever live with: high protein needs, a real requirement for vertical space, and enough intelligence that puzzle feeders count as necessary equipment rather than a nice extra.",
    imageUrl: "/images/breeds/bengal.webp",
    traits: ["Medium", "4-7 kg", "Short spotted coat", "Very high energy"],
    healthFocus: [
      {
        title: "Protein and energy",
        body: "A highly active, muscular cat does best on high-protein nutrition rather than a standard maintenance diet.",
      },
      {
        title: "Enrichment",
        body: "Without climbing space and puzzle work, a Bengal's energy goes into your furniture. Vertical territory is not optional.",
      },
      {
        title: "Grooming",
        body: "The short coat is genuinely low maintenance: a weekly brush is usually enough.",
      },
    ],
    matchTags: ["bengal"],
    keywords: ["bengal"],
    brands: ["Royal Canin", "Drools", "Bellotta"],
    sections: ["food", "treats", "toys", "accessories"],
  },
  {
    slug: "indie-cat",
    name: "Indie Cat",
    species: "cat",
    tagline: "Adaptable, curious, India's own",
    sizeClass: "medium",
    heroTitle: "India's own cat, for every kind of home",
    heroBody:
      "Indie Cats, also called Desi Billi or Indian Domestic Cats, are naturally occurring domestic cats with a wide range of coats, sizes and personalities. They need the same complete, balanced nutrition and preventive care as any other cat, and they settle well into apartments and independent homes alike.",
    imageUrl: "/images/breeds/indie-cat.webp",
    traits: ["Medium", "Varies", "Short coat", "Moderate energy"],
    healthFocus: [
      {
        title: "Complete nutrition",
        body: "Like every cat, an Indie needs animal-based protein and taurine. A complete, balanced food suited to its age works well; wet food adds useful moisture.",
      },
      {
        title: "Preventive care",
        body: "Vaccination, deworming, flea and tick control and sterilisation matter most, especially for rescued cats with an unknown history.",
      },
      {
        title: "Play and enrichment",
        body: "Curious and clever, Indies enjoy wand toys, puzzle feeders, scratching posts and window perches that keep an indoor life interesting.",
      },
    ],
    matchTags: ["indie-cat", "desi-cat", "desi-billi", "indian-domestic-cat"],
    keywords: ["indie cat", "desi billi", "indian domestic cat"],
    brands: ["Drools", "Royal Canin", "Whiskas"],
    sections: ["food", "treats", "grooming", "toys", "accessories"],
  },
]

export const BREED_PROFILES: BreedProfile[] = [...DOGS, ...CATS]

export const getBreedProfile = (slug: string): BreedProfile | undefined =>
  BREED_PROFILES.find((b) => b.slug === slugify(slug))

export const dogBreeds = (): BreedProfile[] =>
  BREED_PROFILES.filter((b) => b.species === "dog")

export const catBreeds = (): BreedProfile[] =>
  BREED_PROFILES.filter((b) => b.species === "cat")

/**
 * The shape lib/homeContent.ts has always exported, rebuilt from this registry
 * so the /products breed filter and the breed pages can never list different
 * breeds. Dogs only — the filter sidebar has always been a dog-breed filter,
 * and the catalogue carries no cat-breed tags to filter on.
 */
export const breedFilterOptions = (): { name: string; slug: string }[] =>
  dogBreeds().map((b) => ({ name: b.name, slug: b.slug }))
