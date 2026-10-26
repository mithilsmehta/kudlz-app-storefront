/**
 * ============================================================
 * KUDLZ & CARE CONTENT
 * ============================================================
 *
 * The section has been renamed twice (Health & Wellness, then Petopedia) and
 * is now Kudlz & Care. This module and components/petopedia/ keep their
 * original filenames on purpose: the name on screen is a marketing decision
 * that has changed three times, and renaming a dozen files with it each time
 * churns the import graph without making anything clearer.
 * ============================================================
 *
 * The built-in copy for Kudlz & Care and the dog/cat department pages. Every
 * item here is the fallback for a field of the Strapi Kudlz & Care entry
 * (api::health-wellness-page): the page copy, videos, FAQs and dog-vs-cat rows,
 * plus the life stages and care questions the dog and cat pages read. Strapi
 * wins field by field; this module only fills what Strapi leaves empty. The
 * long-form guides come from the Blog Posts collection (lib/articles.ts).
 */

export type Species = "dog" | "cat" | "both"
export type LifeStage = "puppy" | "kitten" | "adult" | "senior"

export type WellnessCategory =
  | "nutrition"
  | "grooming"
  | "dental-care"
  | "skin-coat"
  | "digestive-health"
  | "weight-fitness"
  | "behaviour"
  | "preventive-care"

/* ============================================================
   LIFE STAGE
   ============================================================ */

export interface LifeStageCard {
  id: LifeStage
  species: "dog" | "cat"
  label: string
  title: string
  description: string
  focusAreas: string[]
  image: string
  imageAlt: string
  href: string
}

export const LIFE_STAGES: LifeStageCard[] = [
  {
    id: "puppy",
    species: "dog",
    label: "Puppy",
    title: "Puppy",
    description:
      "The first year sets the tone for a lifetime of health: growth, first vaccines and good habits all start here.",
    focusAreas: [
      "Growth & nutrition",
      "Vaccination schedule",
      "Training & socialisation",
      "Teething",
      "First grooming routine",
    ],
    image: "/images/breeds/labrador-retriever.webp",
    imageAlt: "Playful Labrador puppy",
    href: "/kudlz-care?species=dog&stage=puppy#guides",
  },
  {
    id: "adult",
    species: "dog",
    label: "Adult",
    title: "Adult",
    description:
      "The steady years: balanced nutrition, regular exercise and preventive habits keep an adult dog thriving.",
    focusAreas: [
      "Balanced nutrition",
      "Daily exercise",
      "Weight management",
      "Dental care",
      "Preventive vet visits",
    ],
    image: "/images/breeds/german-shepherd.webp",
    imageAlt: "Healthy adult German Shepherd",
    href: "/kudlz-care?species=dog&stage=adult#guides",
  },
  {
    id: "senior",
    species: "dog",
    label: "Senior",
    title: "Senior",
    description:
      "Comfort, mobility and closer monitoring: small adjustments make the golden years easier for older dogs.",
    focusAreas: [
      "Joint & mobility support",
      "Senior-formula nutrition",
      "Weight management",
      "Dental health",
      "Regular vet checks",
    ],
    image: "/images/breeds/rottweiler.webp",
    imageAlt: "Calm senior Rottweiler resting",
    href: "/kudlz-care?species=dog&stage=senior#guides",
  },
  {
    id: "kitten",
    species: "cat",
    label: "Kitten",
    title: "Kitten",
    description:
      "Rapid growth and lots of new experiences: kitten care is about nutrition, gentle handling and early habits.",
    focusAreas: [
      "Growth & nutrition",
      "Vaccination schedule",
      "Litter training",
      "Socialisation",
      "First grooming routine",
    ],
    image: "/images/pets/cat-sit.webp",
    imageAlt: "An illustrated cat sitting attentively",
    href: "/kudlz-care?species=cat&stage=kitten#guides",
  },
  {
    id: "adult",
    species: "cat",
    label: "Adult",
    title: "Adult",
    description:
      "Steady nutrition, enrichment and preventive care keep an adult cat comfortable and content indoors or out.",
    focusAreas: [
      "Lifestyle-based nutrition",
      "Play & enrichment",
      "Weight management",
      "Dental care",
      "Preventive vet visits",
    ],
    image: "/images/breeds/british-shorthair.webp",
    imageAlt: "Healthy adult British Shorthair cat",
    href: "/kudlz-care?species=cat&stage=adult#guides",
  },
  {
    id: "senior",
    species: "cat",
    label: "Senior",
    title: "Senior",
    description:
      "Older cats hide discomfort well, so gentle care, hydration and closer monitoring matter more than ever.",
    focusAreas: [
      "Joint & mobility comfort",
      "Senior-formula nutrition",
      "Hydration",
      "Dental health",
      "Regular vet checks",
    ],
    image: "/images/breeds/persian.webp",
    imageAlt: "Calm long-haired Persian cat",
    href: "/kudlz-care?species=cat&stage=senior#guides",
  },
]

/* ============================================================
   LIFE STAGE — GROUPS ON /kudlz-care
   ============================================================
 *
 * The page shows three stages rather than LIFE_STAGES' six per-species
 * cards: puppy and kitten share the first. When a visitor has picked a
 * species, the card switches to that species' label and photo.
 * LIFE_STAGES above stays as-is — the /dog and /cat department pages read it.
 */

export type LifeStageGroup = "young" | "adult" | "senior"

export interface LifeStageGroupDef {
  id: LifeStageGroup
  label: Record<"both" | "dog" | "cat", string>
  ageLabel: string
  description: string
  topics: string[]
  image: Record<"both" | "dog" | "cat", { src: string; alt: string }>
}

export const LIFE_STAGE_GROUPS: LifeStageGroupDef[] = [
  {
    id: "young",
    label: { both: "Puppy & Kitten", dog: "Puppy", cat: "Kitten" },
    ageLabel: "The first year",
    description: "Nutrition, vaccinations, training and healthy habits for the early months.",
    topics: ["Growth nutrition", "First vaccinations", "Training & socialising"],
    image: {
      both: { src: "/images/pets/cat-sit.webp", alt: "An illustrated cat sitting attentively" },
      dog: { src: "/images/breeds/labrador-retriever.webp", alt: "Young Labrador looking up" },
      cat: { src: "/images/pets/cat-sit.webp", alt: "An illustrated cat sitting attentively" },
    },
  },
  {
    id: "adult",
    label: { both: "Adult", dog: "Adult", cat: "Adult" },
    ageLabel: "The everyday years",
    description: "Balanced nutrition, exercise, grooming and preventive care for everyday life.",
    topics: ["Balanced diet", "Exercise & play", "Preventive care"],
    image: {
      both: { src: "/images/breeds/german-shepherd.webp", alt: "Healthy adult German Shepherd" },
      dog: { src: "/images/breeds/german-shepherd.webp", alt: "Healthy adult German Shepherd" },
      cat: { src: "/images/breeds/british-shorthair.webp", alt: "Adult British Shorthair cat resting" },
    },
  },
  {
    id: "senior",
    label: { both: "Senior", dog: "Senior", cat: "Senior" },
    ageLabel: "The golden years",
    description: "Mobility, comfort, nutrition and wellness support for their golden years.",
    topics: ["Joint & mobility", "Comfort at home", "Regular vet checks"],
    image: {
      both: { src: "/images/breeds/persian.webp", alt: "Calm long-haired Persian cat" },
      dog: { src: "/images/breeds/rottweiler.webp", alt: "Calm Rottweiler sitting outdoors" },
      cat: { src: "/images/breeds/persian.webp", alt: "Calm long-haired Persian cat" },
    },
  },
]

/* ============================================================
   PET QUESTIONS, ANSWERED — HIGH-INTENT SEARCH TOPICS
   ============================================================ */

export interface QuestionTopic {
  title: string
  description: string
  species: Species
  category: WellnessCategory
  readingTime: string
  image: string
  imageAlt: string
  href: string
}

export const QUESTION_TOPICS: QuestionTopic[] = [
  {
    title: "How Much Food Does My Dog Need Every Day?",
    description:
      "Portion sizes change with age, breed size and activity level; here's how to work out the right daily amount.",
    species: "dog",
    category: "nutrition",
    readingTime: "5 min read",
    image: "/images/breeds/labrador-retriever.webp",
    imageAlt: "Dog eating from a bowl",
    href: "/kudlz-care?category=nutrition&species=dog#guides",
  },
  {
    title: "What Should I Feed My Puppy?",
    description:
      "Puppy nutrition needs differ from adult food: what to look for and how often to feed a growing puppy.",
    species: "dog",
    category: "nutrition",
    readingTime: "6 min read",
    image: "/images/breeds/golden-retriever.webp",
    imageAlt: "Puppy being fed by its owner",
    href: "/kudlz-care?category=nutrition&species=dog&stage=puppy#guides",
  },
  {
    title: "How Often Should I Bathe My Dog?",
    description:
      "Too much bathing can dry out skin, too little leaves a coat dull: find the right rhythm for your dog's coat.",
    species: "dog",
    category: "grooming",
    readingTime: "4 min read",
    image: "/images/blog/grooming-guide.webp",
    imageAlt: "Dog being bathed and groomed",
    href: "/kudlz-care?category=grooming&species=dog#guides",
  },
  {
    title: "How Can I Keep My Dog's Teeth Healthy?",
    description:
      "Brushing, dental chews and routine checks: a simple dental routine that actually gets done.",
    species: "dog",
    category: "dental-care",
    readingTime: "5 min read",
    image: "/images/breeds/shih-tzu.webp",
    imageAlt: "Dog having its teeth checked",
    href: "/kudlz-care?category=dental-care&species=dog#guides",
  },
  {
    title: "How Much Exercise Does My Dog Need?",
    description:
      "Activity needs vary hugely by breed and age: a practical guide to daily exercise for dogs.",
    species: "dog",
    category: "weight-fitness",
    readingTime: "5 min read",
    image: "/images/breeds/beagle.webp",
    imageAlt: "Dog running outdoors",
    href: "/kudlz-care?category=weight-fitness&species=dog#guides",
  },
  {
    title: "What Are the Signs of a Healthy Dog?",
    description:
      "From coat condition to energy levels: everyday signs that tell you your dog is doing well.",
    species: "dog",
    category: "preventive-care",
    readingTime: "4 min read",
    image: "/images/breeds/german-shepherd.webp",
    imageAlt: "Alert, healthy-looking dog",
    href: "/kudlz-care?category=preventive-care&species=dog#guides",
  },
  {
    title: "How Much Should My Cat Eat?",
    description:
      "Indoor lifestyle, age and activity all affect portion size: a simple way to get your cat's daily amount right.",
    species: "cat",
    category: "nutrition",
    readingTime: "5 min read",
    image: "/images/breeds/maine-coon.webp",
    imageAlt: "Maine Coon cat sitting at home",
    href: "/kudlz-care?category=nutrition&species=cat#guides",
  },
  {
    title: "What Should I Feed My Kitten?",
    description:
      "Kittens grow fast and need calorie-dense, nutrient-rich food: what to feed and how often.",
    species: "cat",
    category: "nutrition",
    readingTime: "6 min read",
    image: "/images/pets/cat-sit.webp",
    imageAlt: "An illustrated cat sitting attentively",
    href: "/kudlz-care?category=nutrition&species=cat&stage=kitten#guides",
  },
  {
    title: "How Can I Keep My Cat Hydrated?",
    description:
      "Cats are famously poor drinkers: practical ways to encourage healthy water intake.",
    species: "cat",
    category: "digestive-health",
    readingTime: "4 min read",
    image: "/images/pets/cat-sit.webp",
    imageAlt: "An illustrated cat sitting attentively",
    href: "/kudlz-care?category=digestive-health&species=cat#guides",
  },
  {
    title: "How Often Should I Groom My Cat?",
    description:
      "Most cats self-groom, but brushing still matters: how often, and what to watch for.",
    species: "cat",
    category: "grooming",
    readingTime: "4 min read",
    image: "/images/breeds/persian.webp",
    imageAlt: "Long-haired Persian cat with a full coat",
    href: "/kudlz-care?category=grooming&species=cat#guides",
  },
  {
    title: "Why Is My Cat Scratching So Much?",
    description:
      "Scratching can mean boredom, stress or a skin issue: how to tell the difference and what helps.",
    species: "cat",
    category: "behaviour",
    readingTime: "5 min read",
    image: "/images/breeds/bengal.webp",
    imageAlt: "Bengal cat walking indoors",
    href: "/kudlz-care?category=behaviour&species=cat#guides",
  },
  {
    title: "How Can I Keep My Indoor Cat Healthy?",
    description:
      "Enrichment, weight management and routine vet checks: wellness essentials for indoor cats.",
    species: "cat",
    category: "preventive-care",
    readingTime: "5 min read",
    image: "/images/blog/cat-care-guide.webp",
    imageAlt: "Cat relaxing in a tidy home",
    href: "/kudlz-care?category=preventive-care&species=cat#guides",
  },
]

/* ============================================================
   DOGS VS CATS — WELLNESS COMPARISON
   ============================================================ */

export interface ComparisonRow {
  area: string
  dog: string
  cat: string
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  { area: "Nutrition", dog: "Age and activity dependent", cat: "Age and lifestyle dependent" },
  { area: "Exercise", dog: "Daily activity is important", cat: "Play and enrichment" },
  { area: "Grooming", dog: "Depends on coat type", cat: "Regular grooming" },
  { area: "Dental Care", dog: "Regular dental routine", cat: "Regular dental routine" },
  { area: "Hydration", dog: "Fresh water daily", cat: "Hydration is especially important" },
  { area: "Preventive Care", dog: "Vet checks & vaccination", cat: "Vet checks & vaccination" },
]

/* ============================================================
   FAQS — FALLBACK
   ============================================================
 *
 * Shown on /kudlz-care when the Strapi entry has no FAQs. Strapi's list
 * replaces this one entirely; it is not merged.
 */

export interface CareFaq {
  question: string
  answer: string
}

export const FAQ_TITLE = "Frequently asked questions"

export const FAQS: CareFaq[] = [
  {
    question: "How do I choose the right food for my dog?",
    answer:
      "Start with your dog's age, breed size and activity level. Puppies and large breeds need food formulated for growth, adults need a complete and balanced maintenance diet, and seniors often do better on a lighter, joint-friendly formula. Check that the label says the food is complete and balanced, and change foods gradually over 7 to 10 days.",
  },
  {
    question: "How much should I feed my pet every day?",
    answer:
      "The feeding chart on the pack is a starting point. Adjust it for your pet's age, weight, activity and body condition, and split the daily amount into meals. If you can easily feel but not see their ribs, the portion is about right. Your vet can give you a target weight and daily amount.",
  },
  {
    question: "What should an indoor cat eat?",
    answer:
      "Indoor cats burn fewer calories, so they need a complete cat food with controlled calories and good-quality animal protein. Wet food helps with hydration, and fresh water should always be available. Measure portions, since free-feeding is a common cause of weight gain.",
  },
  {
    question: "How can I tell if pet food is genuine?",
    answer:
      "Buy from authorised sellers, check that the seal and batch details are intact, and read the manufacturer and best-before dates on the pack. Be wary of prices far below the market rate or packs that look tampered with. If you have doubts, contact the brand's customer care with the batch number.",
  },
  {
    question: "How often should my pet see a vet?",
    answer:
      "Healthy adult dogs and cats should have a check-up at least once a year, and puppies, kittens and seniors usually need more frequent visits. Keep vaccinations, deworming and tick and flea prevention up to date, and see a vet promptly if your pet stops eating, is lethargic or has vomiting or diarrhoea that lasts.",
  },
  {
    question: "Can the Kudlz & Care guides replace a vet's advice?",
    answer:
      "No. The guides are general information to help you make everyday care decisions. They are not a diagnosis or treatment plan. If your pet is unwell or you are unsure about a symptom, speak to a qualified veterinarian.",
  },
]

/* ============================================================
   PAGE COPY — FALLBACK
   ============================================================
 *
 * Every heading, paragraph, button and video on /kudlz-care. Each field is
 * overridden one by one by the Strapi Kudlz & Care entry when it is filled in;
 * an empty Strapi field keeps the text below.
 */

/** One video card: a YouTube link or an uploaded file (the file is used when there is no link). */
export interface CareShort {
  title: string
  youtubeUrl?: string
  videoUrl?: string
  posterUrl?: string
}

/** The video id from any YouTube link (shorts/, watch?v=, youtu.be/, embed/), or from a bare id. */
export function youtubeId(link?: string): string | undefined {
  const value = link?.trim()
  if (!value) return undefined
  const m = value.match(/(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{6,})/)
  if (m) return m[1]
  return /^[A-Za-z0-9_-]{6,}$/.test(value) ? value : undefined
}

export interface CareCopy {
  heroEyebrow: string
  heroTitle: string
  heroSubtitle: string
  heroSearchPlaceholder: string
  startEyebrow: string
  startTitle: string
  shortsEyebrow: string
  shortsTitle: string
  shortsIntro: string
  guidesEyebrow: string
  guidesTitle: string
  guidesIntro: string
  petPathsEyebrow: string
  petPathsTitle: string
  petPathsIntro: string
  dogPathBody: string
  catPathBody: string
  essentialsEyebrow: string
  essentialsTitle: string
  essentialsIntro: string
  ctaTitle: string
  ctaBody: string
  ctaPrimaryLabel: string
  ctaPrimaryLink: string
  ctaSecondaryLabel: string
  ctaSecondaryLink: string
}

export const CARE_COPY: CareCopy = {
  heroEyebrow: "Kudlz & Care · Pet care guides",
  heroTitle: "A happier,\nhealthier life\nfor your pet.",
  heroSubtitle:
    "Practical guides on nutrition, buying pet food and everyday health — plus the essentials that go with them — for dog and cat parents in India.",
  heroSearchPlaceholder: "Search guides, e.g. puppy food, tick fever",
  startEyebrow: "Start here",
  startTitle: "Guides worth reading first",
  shortsEyebrow: "Watch & learn",
  shortsTitle: "Quick care tips from Kudlz",
  shortsIntro: "Short videos for dog and cat parents. Tap to play right here.",
  guidesEyebrow: "The guide index",
  guidesTitle: "Every guide, one place",
  guidesIntro: "Pick your pet or a topic to narrow the list.",
  petPathsEyebrow: "Care by pet",
  petPathsTitle: "Dogs and cats need different things",
  petPathsIntro: "The same care areas, met in different ways. Start with your pet.",
  dogPathBody:
    "Food by age, breed and size, feeding amounts, and the health problems Indian dog parents should watch for.",
  catPathBody:
    "Nutrition for indoor cats, hydration, hairballs and how to choose food your cat will do well on.",
  essentialsEyebrow: "Care essentials",
  essentialsTitle: "Everyday grooming & wellness",
  essentialsIntro: "A few in-stock picks to go with the guides above.",
  ctaTitle: "Because their happiness matters.",
  ctaBody: "Find everyday essentials and helpful guidance to make caring for your pet simpler.",
  ctaPrimaryLabel: "Shop all essentials",
  ctaPrimaryLink: "/products",
  ctaSecondaryLabel: "Read the Pet Care Journal",
  ctaSecondaryLink: "/blog",
}

export const CARE_SHORTS: CareShort[] = [
  { youtubeUrl: "https://www.youtube.com/shorts/nzRwMkiaw_4", title: "Childhood happiness has no expiry date | Me & Bestie" },
  { youtubeUrl: "https://www.youtube.com/shorts/Lr51MoEL4dg", title: "Apne furry friends ki care kaise karein!" },
  { youtubeUrl: "https://www.youtube.com/shorts/canejvc13E4", title: "Did you know these 3 gentle massage points for dogs?" },
  { youtubeUrl: "https://www.youtube.com/shorts/Q5WSD71wxOs", title: "Did you know? | Play, learn & grow with KUDLZ" },
]

export const CARE_SEO = {
  title: "Kudlz & Care | Pet Health, Nutrition & Wellness Guides",
  description:
    "Practical pet-care guides for dogs and cats in India: food by age, breed and size, buying genuine pet food, indoor cat nutrition and common dog diseases.",
}
