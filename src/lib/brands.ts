/**
 * The two pet kinds the storefront sells for. Kept as a union rather than a
 * free string so a typo in the data below fails the build instead of quietly
 * producing a filter chip that matches nothing.
 */
export type PetKind = "dog" | "cat"

/** What a brand actually makes. Drives the category chips on Shop by Brand. */
export type BrandCategory = "food" | "treats" | "wellness" | "toys" | "grooming" | "hygiene"

/**
 * The filter chips, in display order, with the label each one shows. Declared
 * here beside the data they filter so adding a category to a brand and adding
 * its chip are the same edit — the UI reads this list rather than repeating it.
 */
export const BRAND_FILTERS: { id: "all" | PetKind | BrandCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "dog", label: "Dog" },
  { id: "cat", label: "Cat" },
  { id: "food", label: "Food" },
  { id: "treats", label: "Treats" },
  { id: "wellness", label: "Wellness" },
  { id: "toys", label: "Toys" },
  { id: "grooming", label: "Grooming" },
  { id: "hygiene", label: "Litter & hygiene" },
]

export type BrandFilterId = (typeof BRAND_FILTERS)[number]["id"]

export type Brand = {
  slug: string
  name: string
  tagline: string
  /** Country of origin — only where known; omitted rather than guessed. */
  origin?: string
  description: string
  specialty: string
  badge?: string
  /**
   * Transparent-background logo under /public/images/brands. Optional: a brand
   * added without one still renders, falling back to its initials tile.
   */
  logo?: string
  /**
   * `tint` is the banner's own panel colour at 35% over the page cream, and
   * `accent` is the banner's dominant brand colour, darkened where needed so
   * every pairing clears WCAG AA 4.5:1. Sampled from the banner artwork rather
   * than picked by eye, which is why e.g. Royal Canin's red is #e40002 and not
   * the raw #f80002 — the raw red only reaches 4.0:1.
   */
  tint?: string
  accent?: string
  /**
   * Which pets the brand makes products for, and what it makes. Both drive the
   * filter chips on the Shop by Brand index; `pets` also lets a search for
   * "dog" surface the brands that serve dogs.
   */
  pets: PetKind[]
  categories: BrandCategory[]
  /**
   * Surfaced in the "Popular brands" block above the full directory. A plain
   * flag rather than something derived from `badge`, because a badge describes
   * the product ("Grain free") and this describes demand — the two differ.
   */
  featured?: boolean
  /**
   * The catalogue's `metadata.brand` values this brand covers, when they differ
   * from the display name (e.g. "Dogs Combo" shows products tagged "Kudlz
   * Combo"). Defaults to the name.
   */
  catalogueNames?: string[]
}

/** Other ways the catalogue spells a brand's name, matched as whole words by lib/brandStats.ts. */
const CATALOGUE_SPELLINGS: Record<string, string[]> = {
  groomessence: ["GroomEssence", "Groom Essence", "Groom's Essence", "Grooms Essence"],
  "natures-protection": ["Natures Protection", "Nature's Protection", "Nature Protection"],
}

export const brands: Brand[] = [
  {
    slug: "royal-canin",
    pets: ["dog", "cat"],
    categories: ["food"],
    featured: true,
    logo: "/images/brands/royal-canin.png",
    tint: "#fefcf8",
    accent: "#e40002",
    name: "Royal Canin",
    tagline: "Breed & life-stage precision nutrition",
    origin: "France",
    description:
      "Formulas tailored down to breed size, age, and specific health sensitivities, built on veterinary research rather than one-size-fits-all recipes.",
    specialty: "Vet-formulated, breed-specific diets",
  },
  {
    slug: "pedigree",
    pets: ["dog"],
    categories: ["food", "treats"],
    featured: true,
    logo: "/images/brands/pedigree.png",
    tint: "#fff2cf",
    accent: "#b6141e",
    name: "Pedigree",
    tagline: "Everyday nutrition, trusted for generations",
    origin: "USA",
    description:
      "Widely available everyday food and dental chews, formulated for complete daily nutrition at an accessible price point.",
    specialty: "Everyday food & dental chews",
  },
  {
    slug: "himalaya",
    pets: ["dog", "cat"],
    categories: ["wellness", "grooming"],
    logo: "/images/brands/himalaya.png",
    tint: "#fbfbf7",
    accent: "#361910",
    name: "Himalaya",
    tagline: "Herbal wellness for pets",
    origin: "India",
    description:
      "Ayurvedic-inspired supplements and grooming products: joint care, skin health, and herbal shampoos formulated for Indian climates and coat types.",
    specialty: "Herbal supplements & grooming",
  },
  {
    slug: "kong",
    pets: ["dog", "cat"],
    categories: ["toys", "treats"],
    featured: true,
    logo: "/images/brands/kong.png",
    tint: "#fefaf7",
    accent: "#dd0b28",
    name: "Kong",
    tagline: "Built to last, made to play",
    origin: "USA",
    description:
      "Durable rubber toys and enrichment feeders designed for real chewers and for mental stimulation.",
    specialty: "Durable toys & enrichment",
  },
  {
    slug: "drools",
    pets: ["dog", "cat"],
    categories: ["food", "treats"],
    featured: true,
    logo: "/images/brands/drools.png",
    tint: "#fafcfb",
    accent: "#03549f",
    name: "Drools",
    tagline: "Affordable, complete nutrition",
    origin: "India",
    description:
      "India's home-grown pet food brand, with balanced everyday formulas at a price point built for multi-dog and larger households.",
    specialty: "Everyday & large-pack food",
  },
  {
    slug: "farmina",
    pets: ["dog", "cat"],
    categories: ["food"],
    logo: "/images/brands/logos/farmina.webp",
    tint: "#f7fafa",
    accent: "#015ba9",
    name: "Farmina",
    tagline: "Grain-free, ancestral-inspired diets",
    origin: "Italy",
    description:
      "Natural, grain-free recipes with named animal proteins and no artificial additives, for owners who read the ingredient list first.",
    specialty: "Grain-free, natural ingredients",
    badge: "Grain free",
  },
  {
    slug: "trixie",
    pets: ["dog", "cat"],
    categories: ["toys", "grooming"],
    logo: "/images/brands/trixie.png",
    tint: "#f6f9f3",
    accent: "#351910",
    name: "Trixie",
    tagline: "Practical gear for everyday life",
    origin: "Germany",
    description:
      "Harnesses, beds, and accessories engineered for durability and comfort: practical, no-frills gear that holds up to daily use.",
    specialty: "Harnesses, beds & accessories",
  },

  /*
   * Brands added from the supplied logo set (public/images/brands/logos).
   *
   * Copy here is deliberately thin: a tagline is either the brand's own slogan
   * as printed on its logo, or what the live catalogue shows Kudlz stocking
   * from it. No origin, history or quality claims were supplied for these, so
   * none are written — fill them in when the brand provides them. `pets` and
   * `categories` are left empty where the range isn't known yet; the index
   * page adds what the catalogue shows once products are listed.
   */
  newBrand("munchos", "Munchos", ["dog"], ["treats"], "Dog treats"),
  newBrand("howbone", "Howbone"),
  newBrand("jerhigh", "JerHigh", ["dog"], ["food", "treats"], "Feed me with love"),
  newBrand("goodies", "Goodies"),
  newBrand("first-bark", "First Bark", ["dog"], ["treats"], "Dog treats"),
  newBrand("abk-imports", "ABK Imports"),
  newBrand("jinny", "Jinny", ["cat"], ["food"], "Back home for food"),
  newBrand("bellotta", "Bellotta", ["cat"], ["food"], "Cat food"),
  newBrand("bio-groom", "Bio-Groom", [], ["grooming"]),
  newBrand("manav-pet-vet", "Manav Pet & Vet"),
  newBrand("gnawlers", "Gnawlers", ["dog", "cat"], ["treats"], "Treats for dogs & cats"),
  newBrand("carno", "Carno"),
  newBrand("matisse", "Matisse", ["cat"], ["food"], "Premium quality dry cat food"),
  newBrand("petkin", "Petkin"),
  newBrand("marvo", "Marvo"),
  newBrand("simple-solution", "Simple Solution"),
  newBrand("wonder-white", "Wonder White", ["cat"], ["hygiene"], "Naturally perfect cat litter"),
  newBrand("tito-boo", "Tito Boo"),
  newBrand("wanpy", "Wanpy"),
  newBrand("sreema-feeds", "Sreema Feeds"),
  newBrand("petsnugs", "Petsnugs"),
  newBrand("vetlife", "VetLife"),
  newBrand("sipp", "SIPP"),
  {
    ...newBrand("moe", "MOE", ["dog", "cat"], ["grooming"], "Grooming for dogs & cats"),
    // Black wordmark, from the logo.
    tint: "#f1f1f1",
    accent: "#3d3d3d",
  },

  {
    ...newBrand("canine-creek", "Canine Creek", ["dog"], ["food"], "Advanced pet nutrition"),
    logo: "/images/brands/logos/canine-creek.png",
    // Charcoal wordmark, from the logo.
    tint: "#f1f1f1",
    accent: "#3d3d3d",
  },

  {
    ...newBrand("purepet", "Purepet", ["dog"], ["food"], "Complete food for dogs"),
    tint: "#e9ebf6",
    accent: "#2b3990",
  },
  {
    ...newBrand("chappi", "Chappi", ["dog"], ["food"], "Dog food"),
    tint: "#e7eef8",
    accent: "#1d4f9c",
  },
  {
    ...newBrand("orijen", "Orijen", ["dog"], ["food"], "Nourish as nature intended"),
    catalogueNames: ["Orijen", "Origen"],
    tint: "#fbe8e6",
    accent: "#c42f25",
  },
  {
    ...newBrand("first-meow", "First Meow", ["cat"], ["treats"], "Healthy applause for the adorable paws"),
    tint: "#e6f5ea",
    accent: "#1d7a35",
  },

  /*
   * Brands of the live catalogue that came without a logo file. The tagline is
   * what Kudlz stocks from each (no claims of their own were supplied); the
   * logo is left empty so the tile shows the brand's wordmark until one is
   * uploaded in Strapi.
   */
  ...(
    [
      ["acana", "Acana", ["dog", "cat"], ["food"], "Dry food for dogs & cats"],
      ["tauro-pro", "Tauro Pro", ["dog", "cat"], ["grooming"], "Grooming & skin care for dogs & cats"],
      ["natures-protection", "Natures Protection", ["dog"], ["food"], "Dry food for dogs"],
      ["inaba", "Inaba", ["cat", "dog"], ["treats"], "Treats for cats & dogs"],
      ["go-native", "Go Native", ["dog"], ["food"], "Dry food for dogs"],
      ["groomessence", "GroomEssence", ["dog", "cat"], ["grooming"], "Grooming for dogs & cats"],
      ["little-big-paw", "Little Big Paw", ["dog"], ["food"], "Wet food for dogs"],
      ["bonacibo", "Bonacibo", ["cat"], ["food"], "Dry food for cats"],
      ["leader", "Leader", ["dog"], ["food"], "Dry food for dogs"],
      ["fabled", "Fabled", ["dog"], ["food"], "Dry food for dogs"],
      ["story-tails", "Story Tails", ["dog"], ["hygiene"], "Hygiene care for dogs"],
    ] as [string, string, PetKind[], BrandCategory[], string][]
  ).map(([slug, name, pets, categories, tagline]) => ({
    ...newBrand(slug, name, pets, categories, tagline),
    logo: undefined,
    // Spellings the supplier sheets use for the same brand (see BRAND_ALIASES in productFacets.ts).
    ...(CATALOGUE_SPELLINGS[slug] ? { catalogueNames: CATALOGUE_SPELLINGS[slug] } : {}),
  })),

  // Kudlz's own bundles, one brand. The supplier sheets tag dog bundles
  // "Kudlz Combo" and cat bundles plain "Combo"; both land here.
  {
    ...newBrand("kudlz-combo", "Kudlz Combo", ["dog", "cat"], ["treats"], "Treat bundles by Kudlz"),
    catalogueNames: ["Kudlz Combo", "Combo"],
    logo: "/images/logo/kudlz-logo-navy.svg",
    tint: "#fdf1e8",
    accent: "#00025a",
  },
]

/**
 * Each logo's dominant colour, sampled from the artwork itself (most-weighted
 * non-white pixel, saturation counted double). `accent` is that colour
 * darkened until it clears WCAG AA 4.5:1 on white; `tint` is it at 12% over
 * white. They colour the generated banner for brands without a supplied one.
 * A function, not a const, so it is hoisted above the `brands` array that
 * calls it.
 */
function logoColours(slug: string): { accent: string; tint: string } | undefined {
  return ({
    "abk-imports": { accent: "#c64431", tint: "#fae9e7" },
    bellotta: { accent: "#8b723c", tint: "#f6f2ea" },
    "bio-groom": { accent: "#747474", tint: "#f9f9f9" },
    carno: { accent: "#1763af", tint: "#e3ecf5" },
    farmina: { accent: "#0570ba", tint: "#e1eef7" },
    "first-bark": { accent: "#a1611c", tint: "#fef2e6" },
    gnawlers: { accent: "#ba570d", tint: "#fdeee2" },
    goodies: { accent: "#3a3a3a", tint: "#f4f4ee" },
    howbone: { accent: "#494949", tint: "#ededed" },
    jerhigh: { accent: "#078439", tint: "#e1f5e9" },
    jinny: { accent: "#9b582a", tint: "#f3ebe5" },
    "manav-pet-vet": { accent: "#7f6b58", tint: "#fef9f5" },
    marvo: { accent: "#591810", tint: "#f5ecea" },
    matisse: { accent: "#7a5a2c", tint: "#f9f6f0" },
    munchos: { accent: "#817808", tint: "#fefce2" },
    petkin: { accent: "#2b7fa3", tint: "#e8f5fb" },
    petsnugs: { accent: "#6d5a2c", tint: "#f6f2e8" },
    "simple-solution": { accent: "#c41e17", tint: "#fce5e4" },
    sipp: { accent: "#b25d0a", tint: "#fcefe2" },
    "sreema-feeds": { accent: "#2c4a8c", tint: "#eef1f8" },
    "tito-boo": { accent: "#747578", tint: "#f6f7f9" },
    vetlife: { accent: "#3d65a3", tint: "#eaeef5" },
    wanpy: { accent: "#d73218", tint: "#ffe7e4" },
    "wonder-white": { accent: "#04789e", tint: "#e1f6fd" },
  } as Record<string, { accent: string; tint: string }>)[slug]
}

/** A logo-set brand: name, logo and only the facts that are actually known. */
function newBrand(
  slug: string,
  name: string,
  pets: PetKind[] = [],
  categories: BrandCategory[] = [],
  tagline = "",
): Brand {
  return {
    slug,
    name,
    pets,
    categories,
    logo: `/images/brands/logos/${slug}.webp`,
    ...logoColours(slug),
    tagline,
    description: "",
    specialty: tagline,
  }
}

export function getBrand(slug: string) {
  return brands.find((b) => b.slug === slug)
}
