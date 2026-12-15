// CI/CD pipeline test - safe to remove after confirming auto-deploy works.
import { slugify } from "./slugify"
import { STRAPI_TAG } from "./revalidate"
import { BUY_2_GET_1_TAG } from "./productTags"
import { BREED_PROFILES, type BreedProfile } from "./breeds"
import { brands as BRAND_REGISTRY, type Brand } from "./brands"
import { BLOG_COPY, type BlogCopy, type BlogLink } from "./blogContent"
import { STORE_FALLBACK } from "./storeContent"
import { CARE_COPY, youtubeId, type CareCopy, type CareShort } from "./kudlzCareContent"

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"

/**
 * Which Store entry in Strapi this storefront reads. Strapi holds one entry per
 * brand (kudlz and charwaha share the CMS), and every query below narrows to
 * this slug — get it wrong and the site renders its hardcoded fallbacks with no
 * error, which looks identical to Strapi being down.
 *
 * Read from env rather than hardcoded because the storefront and the Strapi row
 * have to be renamed together. Keeping the slug configurable means a deployment
 * whose CMS has not been migrated yet can set NEXT_PUBLIC_STRAPI_STORE_SLUG=kudl
 * and keep working, instead of silently losing all its content.
 *
 * Only content types genuinely shared with Charwaha (Store, Header, Footer,
 * About Page, Contact Page, Team Member, Brand, Banner, Testimonial, Blog Post,
 * the old Homepage, Category SEO, Product SEO) carry a `store` field and use
 * this filter or its enum form, STORE_ENUM. The KUDLZ
 * page-oriented types below (Home Page, Dogs, Cats, Shop By Need, Nutrition &
 * Supplements, Service, Offers, Learn) are Strapi singleTypes with no `store`
 * field — there is exactly one of each, KUDLZ-only — so their fetchers below
 * never reference STORE_SLUG.
 */
const STORE_SLUG = process.env.NEXT_PUBLIC_STRAPI_STORE_SLUG || "kudlz"

/**
 * Appends `status=draft` when Next.js Draft Mode is on (entered via
 * /api/preview, which Strapi's own Preview button opens). Every fetch below
 * routes through this, so turning on preview shows unpublished edits across
 * the whole page without each fetcher needing its own draft-mode check.
 *
 * Safe to call outside a request (e.g. a build script): draftMode() throws
 * outside the Next.js request lifecycle, so this falls back to the published
 * path rather than failing the caller.
 */
async function withDraftStatus(path: string): Promise<{ path: string; isDraft: boolean }> {
  try {
    const { draftMode } = await import("next/headers")
    const { isEnabled } = await draftMode()
    if (!isEnabled) return { path, isDraft: false }
    return {
      path: `${path}${path.includes("?") ? "&" : "?"}status=draft`,
      isDraft: true,
    }
  } catch {
    return { path, isDraft: false }
  }
}

/**
 * Every Strapi read shares this: a short revalidate window instead of
 * `no-store`, so a fresh page load can be served from Next's Data Cache
 * instead of paying a network round-trip to Strapi on every single request,
 * plus a timeout so a slow/unreachable CMS can't hang a page render
 * indefinitely — both functions above already treat a failed fetch as "no
 * content", so timing one out degrades the same way a 500 already does.
 *
 * 60s means an editor's change is live within a minute, which is fine for
 * marketing content — nothing here is per-user or time-critical the way cart
 * or pricing data is. Draft mode (Strapi's own Preview button) always bypasses
 * this cache with `no-store` instead, since a previewer expects to see their
 * edit immediately, not up to 60s later.
 */
/**
 * Strapi only serves drafts to an authenticated caller (see
 * apps/strapi-cms/src/middlewares/public-drafts.ts), so preview sends a
 * read-only API token. Server-only: never NEXT_PUBLIC_. Without it, preview
 * quietly shows published content.
 */
const draftHeaders = (isDraft: boolean): HeadersInit | undefined =>
  isDraft && process.env.STRAPI_PREVIEW_TOKEN
    ? { Authorization: `Bearer ${process.env.STRAPI_PREVIEW_TOKEN}` }
    : undefined

const STRAPI_REVALIDATE_SECONDS = 60
const STRAPI_TIMEOUT_MS = 8000

async function strapiFetch(path: string) {
  const { path: fullPath, isDraft } = await withDraftStatus(path)

  return fetch(
    `${STRAPI_URL}/api/${fullPath}`,
    isDraft
      ? { cache: "no-store", headers: draftHeaders(true) }
      : {
          // Strapi's webhook refreshes this tag at once (app/api/revalidate).
          next: { revalidate: STRAPI_REVALIDATE_SECONDS, tags: [STRAPI_TAG] },
          signal: AbortSignal.timeout(STRAPI_TIMEOUT_MS),
        }
  )
}

async function fetchStrapiList<T>(path: string): Promise<T[]> {
  try {
    const res = await strapiFetch(path)

    if (!res.ok) return []

    const json = await res.json()
    return json.data ?? []
  } catch {
    return []
  }
}

/**
 * The per-store pages (about, contact, the old homepage) are Strapi collection
 * types holding one entry per store, so these endpoints return an array — the
 * store filter narrows it to the single entry for this site.
 */
async function fetchStrapiSingle<T>(path: string): Promise<T | null> {
  try {
    const res = await strapiFetch(path)

    if (!res.ok) return null

    const json = await res.json()

    return (Array.isArray(json.data) ? json.data[0] : json.data) ?? null
  } catch {
    return null
  }
}

/**
 * The KUDLZ page-oriented content types (Home Page, Dogs, Cats, Shop By Need,
 * Nutrition & Supplements, Service, Offers, Learn) are true Strapi singleTypes:
 * `GET /api/<path>` returns `{ data: {...} | null }` directly, never an array,
 * and there is no `filters[store]` to apply.
 */
async function fetchSingleType<T>(path: string): Promise<T | null> {
  try {
    const res = await strapiFetch(path)

    if (!res.ok) return null

    const json = await res.json()
    return json.data ?? null
  } catch {
    return null
  }
}

/**
 * Several components need the same singleton content (the header, the store's
 * brand identity, the homepage) on one render. Without this each one fires its
 * own request during the same request's ~100ms window. This is a request
 * merger, not a cache — it does nothing once that window passes, which is what
 * `STRAPI_REVALIDATE_SECONDS` above is for.
 */
const inflight = new Map<string, Promise<any>>()

function dedupe<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key)
  if (existing) return existing

  const request = fn().finally(() => {
    // Cleared shortly AFTER the request settles, not on the next microtask:
    // clearing early meant concurrent callers each started their own fetch,
    // which turned a render loop into a request storm.
    setTimeout(() => inflight.delete(key), 100)
  })

  inflight.set(key, request)
  return request
}

function mediaUrl(media: any): string | undefined {
  const url = media?.url

  if (!url) return undefined

  return url.startsWith("http") ? url : `${STRAPI_URL}${url}`
}

const toLink = (d: any): { label: string; url: string } => ({
  label: d.label,
  url: d.url,
})

// =========================
// =========================
// HOME PAGE
// =========================

export interface StrapiHeroSlide {
  eyebrow?: string
  title: string
  /** Optional second line, shown in the brand coral under the title. */
  highlight?: string
  description?: string
  imageUrl?: string
  mobileImageUrl?: string
  /** Editor-written alt text for the hero artwork; falls back to the title. */
  imageAlt?: string
  ctaLabel?: string
  ctaLink?: string
  secondaryCtaLabel?: string
  secondaryCtaLink?: string
}

export interface StrapiIconLabel {
  icon?: string
  label: string
  sub?: string
}

export interface StrapiBreed {
  name: string
  imageUrl?: string
  link?: string
}

export interface StrapiEcosystemVertical {
  label: string
  detail?: string
  color?: string
  href?: string
  isLive: boolean
}

export interface StrapiHomePage {
  announcementText?: string
  announcementLinkLabel?: string
  announcementLinkUrl?: string

  heroSlides: StrapiHeroSlide[]
  heroFeatures: StrapiIconLabel[]

  playHomeAnimations?: boolean
  /** Page text lines by key (Home Page > Page text), see useHomeCopy. */
  copy?: Record<string, string>
  /** Page pictures by key (Home Page > Page pictures), see useHomeImage. */
  copyImages?: Record<string, { url: string; alt?: string }>
  welcomeTitleLead?: string
  welcomeTitleTrail?: string
  welcomeSubtitle?: string
  welcomeNamePrompt?: string
  welcomePrimaryCtaLabel?: string
  welcomeSecondaryCtaLabel?: string
  dogCardEyebrow?: string
  dogCardTitle?: string
  dogCardLinkLabel?: string
  catCardEyebrow?: string
  catCardTitle?: string
  catCardLinkLabel?: string
  offersTitle?: string
  offersSubtitle?: string
  helpTitle?: string
  helpSubtitle?: string

  dayTitle?: string
  dayLede?: string
  breakfastTitle?: string
  lunchTitle?: string
  lunchLede?: string
  sunsetTitle?: string
  duskTitle?: string
  welcomeSceneDogImageUrl?: string
  welcomeSceneCatImageUrl?: string
  dogCardImageUrl?: string
  catCardImageUrl?: string
  helpImageDogUrl?: string
  helpImageCatUrl?: string

  shopByPetEyebrow?: string
  shopByPetTitle?: string
  shopByPetSubtitle?: string

  ecosystemTitle?: string
  ecosystemBodyParagraph1?: string
  ecosystemBodyParagraph2?: string
  ecosystemCtaLabel?: string
  ecosystemCtaLink?: string
  ecosystemVerticals: StrapiEcosystemVertical[]

  /** Feeds the deals promo banner inside TopNav's Dogs/Cats mega menu. */
  dealsTitle?: string
  dealsSubtitle?: string
  dealsCtaLabel?: string
  dealsCtaLink?: string

  /*
   * ── Sections below are NOT fields on the Strapi home-page content type ──
   *
   * The components for them (DealsBanner, StatsStrip, Services, ShopByBrand,
   * Testimonials, BlogPreview, Newsletter, AppPromo, CategoryQuickLinks) were
   * written to read these, but the CMS schema stops short of them and
   * getHomePage() below never sets any of them — every one is always
   * `undefined` at runtime.
   *
   * That is not a bug: each component pairs its read with a hardcoded
   * fallback, so the page renders its designed copy either way. Declaring the
   * fields here is what lets TypeScript see that, instead of failing the
   * build on names it cannot find — the site's behavior is identical with or
   * without this block. None of these components are currently rendered (see
   * components/home/HomeClient.tsx's own note on this) but the fields stay
   * typed so that compiling the repo doesn't depend on whether they're wired
   * into a page right now.
   */

  quickLinks?: StrapiHomeQuickLink[]

  shopByBreedEyebrow?: string
  shopByBreedTitle?: string
  shopByBreedSubtitle?: string
  breeds?: StrapiBreed[]

  dealsImageUrl?: string
  dealsBadgeLabel?: string

  statsSectionTitle?: string
  statsSectionSubtitle?: string
  statsImageUrl?: string
  stats?: StrapiHomeStat[]

  servicesSectionEyebrow?: string
  servicesSectionTitle?: string
  servicesSectionDescription?: string
  servicesCtaLabel?: string
  featuredServices?: StrapiServiceCatalogItem[]

  brandsSectionEyebrow?: string
  brandsSectionTitle?: string
  brandsSectionDescription?: string
  brands?: StrapiHomeBrand[]

  testimonialsSectionEyebrow?: string
  testimonialsSectionTitle?: string
  testimonialsSectionDescription?: string
  testimonials?: StrapiHomeTestimonial[]

  blogSectionEyebrow?: string
  blogSectionTitle?: string
  blogSectionDescription?: string

  newsletterTitle?: string
  newsletterSubtitle?: string
  newsletterDisclosure?: string
  newsletterImageUrl?: string

  appPromoLabel?: string
  appPromoTitle?: string
  appPromoBody?: string
  appStoreBadgeText?: string
  googlePlayBadgeText?: string
  appPromoImageUrl?: string

  seo?: StrapiSeo
  seoContent?: string
  faqs: StrapiFaqEntry[]
}

/** One pill in the quick-links row above the homepage grid. */
export interface StrapiHomeQuickLink {
  label: string
  url: string
}

/**
 * One figure in the stats strip. `icon` is looked up in a small name -> icon
 * map in the component, which falls back to a paw when the name is unknown, so
 * a typo in the CMS costs an icon rather than the section.
 */
export interface StrapiHomeStat {
  icon?: string
  value: string
  label: string
}

/**
 * One brand in the marquee. `link` is optional because the component builds a
 * `?brand=<name>` filter URL when the CMS gives none.
 */
export interface StrapiHomeBrand {
  name: string
  link?: string
}

/**
 * One review card. `rating` is required (the component rounds it to draw
 * stars); the portrait falls back to a positional stock image when the CMS
 * carries no avatar.
 */
export interface StrapiHomeTestimonial {
  customerName: string
  subject?: string
  rating: number
  quote: string
  avatarUrl?: string
}

const HOME_PAGE_POPULATE = [
  "populate[heroSlides][populate][image]=true",
  "populate[heroSlides][populate][mobileImage]=true",
  "populate[heroFeatures]=true",
  "populate[copyLines]=true",
  "populate[copyImages][populate][image]=true",
  "populate[welcomeSceneDogImage]=true",
  "populate[welcomeSceneCatImage]=true",
  "populate[dogCardImage]=true",
  "populate[catCardImage]=true",
  "populate[helpImageDog]=true",
  "populate[helpImageCat]=true",
  "populate[ecosystemVerticals]=true",
  "populate[faqs]=true",
  "populate[seo][populate][metaImage]=true",
].join("&")

/** One page's text lines and pictures by key (Strapi: Page Text). */
export interface StrapiPageText {
  copy: Record<string, string>
  images: Record<string, { url: string; alt?: string }>
}

/** One entry's text lines and pictures, by key. */
const toPageText = (lines: any[] | undefined, pictures: any[] | undefined): StrapiPageText => ({
  copy: Object.fromEntries((lines ?? []).filter((l: any) => l?.key && typeof l.text === "string" && l.text.trim()).map((l: any) => [l.key, l.text.trim()])),
  images: Object.fromEntries((pictures ?? []).map((i: any) => [i?.key, { url: mediaUrl(i?.image), alt: i?.alt || undefined }]).filter(([k, v]: any) => k && v.url)),
})

const PET_PAGE_TEXT_POPULATE = "?populate[copyLines]=true&populate[copyImages][populate][image]=true"

/**
 * Every Page Text entry of this store, by page ("offers", "kudlz-care", ...), plus Strapi's Dogs page and Cats page
 * (the words and pictures of /dog and /cat, KUDLZ only) as "dog-page" and "cat-page". Empty when Strapi is unreachable.
 */
export async function getPageTexts(): Promise<Record<string, StrapiPageText>> {
  return dedupe("page-texts", async () => {
    const kudlz = STORE_SLUG === "kudlz"
    const [list, dogPage, catPage] = await Promise.all([
      fetchStrapiList<any>(
        `page-texts?filters[store][slug][$eq]=${STORE_SLUG}&populate[lines]=true&populate[pictures][populate][image]=true&pagination[pageSize]=100`
      ),
      kudlz ? fetchSingleType<any>("dog-page" + PET_PAGE_TEXT_POPULATE) : null,
      kudlz ? fetchSingleType<any>("cat-page" + PET_PAGE_TEXT_POPULATE) : null,
    ])
    const texts: Record<string, StrapiPageText> = Object.fromEntries(
      list.filter((p: any) => p?.page).map((p: any) => [p.page, toPageText(p.lines, p.pictures)])
    )
    if (dogPage) texts["dog-page"] = toPageText(dogPage.copyLines, dogPage.copyImages)
    if (catPage) texts["cat-page"] = toPageText(catPage.copyLines, catPage.copyImages)
    return texts
  })
}

/** Server components: `const t = await getPageCopy("faq")`, then `t("faq.still-need-help", "Still need help?")`. */
export async function getPageCopy(page: string): Promise<(key: string, fallback: string) => string> {
  const copy = (await getPageTexts())[page]?.copy
  return (key, fallback) => copy?.[key] || fallback
}

/** Server components: `const img = await getPageImage("faq")`, then `img("faq.img-dog", "/images/dog.webp")`. */
export async function getPageImage(page: string): Promise<(key: string, fallback: string) => string> {
  const images = (await getPageTexts())[page]?.images
  return (key, fallback) => images?.[key]?.url || fallback
}

/**
 * A collectionType now (one entry per brand, matching About/Contact Page) —
 * it used to be a KUDLZ-only singleType, same underlying table
 * (`home_pages`), so no data migration was needed to convert it.
 */
export async function getHomePage(): Promise<StrapiHomePage | null> {
  return dedupe("home-page", async () => {
    const list = await fetchStrapiList<any>(
      `home-pages?filters[store][slug][$eq]=${STORE_SLUG}&${HOME_PAGE_POPULATE}`
    )
    const data = list[0]
    if (!data) return null

    return {
      announcementText: data.announcementText,
      announcementLinkLabel: data.announcementLinkLabel,
      announcementLinkUrl: data.announcementLinkUrl,

      heroSlides: (data.heroSlides ?? []).map((s: any) => ({
        eyebrow: s.eyebrow,
        title: s.title,
        highlight: s.highlight,
        description: s.description,
        imageUrl: mediaUrl(s.image),
        mobileImageUrl: mediaUrl(s.mobileImage),
        imageAlt: s.imageAlt,
        ctaLabel: s.ctaLabel,
        ctaLink: s.ctaLink,
        secondaryCtaLabel: s.secondaryCtaLabel,
        secondaryCtaLink: s.secondaryCtaLink,
      })),
      heroFeatures: (data.heroFeatures ?? []).map((f: any) => ({ icon: f.icon, label: f.label, sub: f.sub })),

      playHomeAnimations: data.playHomeAnimations,
      copy: Object.fromEntries((data.copyLines ?? []).filter((l: any) => l?.key && typeof l.text === "string" && l.text.trim()).map((l: any) => [l.key, l.text.trim()])),
      copyImages: Object.fromEntries((data.copyImages ?? []).map((i: any) => [i?.key, { url: mediaUrl(i?.image), alt: i?.alt || undefined }]).filter(([k, v]: any) => k && v.url)),
      welcomeTitleLead: data.welcomeTitleLead,
      welcomeTitleTrail: data.welcomeTitleTrail,
      welcomeSubtitle: data.welcomeSubtitle,
      welcomeNamePrompt: data.welcomeNamePrompt,
      welcomePrimaryCtaLabel: data.welcomePrimaryCtaLabel,
      welcomeSecondaryCtaLabel: data.welcomeSecondaryCtaLabel,
      dogCardEyebrow: data.dogCardEyebrow,
      dogCardTitle: data.dogCardTitle,
      dogCardLinkLabel: data.dogCardLinkLabel,
      catCardEyebrow: data.catCardEyebrow,
      catCardTitle: data.catCardTitle,
      catCardLinkLabel: data.catCardLinkLabel,
      offersTitle: data.offersTitle,
      offersSubtitle: data.offersSubtitle,
      helpTitle: data.helpTitle,
      helpSubtitle: data.helpSubtitle,

      dayTitle: data.dayTitle,
      dayLede: data.dayLede,
      breakfastTitle: data.breakfastTitle,
      lunchTitle: data.lunchTitle,
      lunchLede: data.lunchLede,
      sunsetTitle: data.sunsetTitle,
      duskTitle: data.duskTitle,
      welcomeSceneDogImageUrl: mediaUrl(data.welcomeSceneDogImage),
      welcomeSceneCatImageUrl: mediaUrl(data.welcomeSceneCatImage),
      dogCardImageUrl: mediaUrl(data.dogCardImage),
      catCardImageUrl: mediaUrl(data.catCardImage),
      helpImageDogUrl: mediaUrl(data.helpImageDog),
      helpImageCatUrl: mediaUrl(data.helpImageCat),

      shopByPetEyebrow: data.shopByPetEyebrow,
      shopByPetTitle: data.shopByPetTitle,
      shopByPetSubtitle: data.shopByPetSubtitle,

      ecosystemTitle: data.ecosystemTitle,
      ecosystemBodyParagraph1: data.ecosystemBodyParagraph1,
      ecosystemBodyParagraph2: data.ecosystemBodyParagraph2,
      ecosystemCtaLabel: data.ecosystemCtaLabel,
      ecosystemCtaLink: data.ecosystemCtaLink,
      ecosystemVerticals: (data.ecosystemVerticals ?? []).map((v: any) => ({
        label: v.label, detail: v.detail, color: v.color, href: v.href, isLive: v.isLive ?? true,
      })),

      dealsTitle: data.dealsTitle,
      dealsSubtitle: data.dealsSubtitle,
      dealsCtaLabel: data.dealsCtaLabel,
      dealsCtaLink: data.dealsCtaLink,

      seo: toSeo(data.seo),
      seoContent: data.seoContent,
      faqs: toFaqs(data.faqs),
    }
  })
}
// =========================
// DOGS / CATS PAGES
// =========================

export interface StrapiNavCategory {
  label: string
  link?: string
  items: { label: string; url: string }[]
}

/** `shared.card` — a titled, optionally illustrated link (collections, the mega menu feature). */
export interface StrapiPromoCard {
  eyebrow?: string
  title: string
  description?: string
  imageUrl?: string
  link?: string
  badge?: string
}

/** `shared.need-tag` — the wording for one of the fixed needs in lib/needProducts.ts. */
export interface StrapiNeedTag {
  needId: string
  label: string
  description?: string
}

/** `shared.expert-note` — the Care desk band's advice. */
export interface StrapiExpertNote {
  quote: string
  name?: string
  credentials?: string
  imageUrl?: string
  ctaLabel?: string
  ctaLink?: string
}

/**
 * The Dogs / Cats menu in the header (Strapi: "Dogs menu" / "Cats menu"). The mega menu renders on every route,
 * so the root layout loads this. The /dog and /cat pages themselves read Page Text "Dog and Cat pages".
 */
export interface StrapiPetPage {
  heroImageUrl?: string
  popularBrands: { label: string; url: string }[]
  breedGrid: StrapiBreed[]
  megaMenuFeature?: StrapiPromoCard
}

const PET_PAGE_POPULATE = "heroImage,popularBrands,breedGrid.image,megaMenuFeature.image"

const toPromoCard = (d: any): StrapiPromoCard | undefined =>
  d?.title
    ? {
        eyebrow: d.eyebrow,
        title: d.title,
        description: d.description,
        imageUrl: mediaUrl(d.image),
        link: d.link,
        badge: d.badge,
      }
    : undefined

const toPetPage = (data: any): StrapiPetPage => ({
  heroImageUrl: mediaUrl(data.heroImage),
  popularBrands: (data.popularBrands ?? []).map(toLink),
  // /shop-by-breed only redirects to /shop-by-need; link the final URL (QA BUG-025).
  breedGrid: (data.breedGrid ?? []).map((b: any) => ({ name: b.name, imageUrl: mediaUrl(b.image), link: b.link?.replace(/^\/shop-by-breed(?=\/|$)/, "/shop-by-need") })),
  megaMenuFeature: toPromoCard(data.megaMenuFeature),
})

export async function getDogsPage(): Promise<StrapiPetPage | null> {
  return dedupe("dogs-page", async () => {
    const data = await fetchSingleType<any>(`dogs-page?populate=${PET_PAGE_POPULATE}`)
    return data ? toPetPage(data) : null
  })
}

export async function getCatsPage(): Promise<StrapiPetPage | null> {
  return dedupe("cats-page", async () => {
    const data = await fetchSingleType<any>(`cats-page?populate=${PET_PAGE_POPULATE}`)
    return data ? toPetPage(data) : null
  })
}

// =========================
// NUTRITION & SUPPLEMENTS PAGE
// =========================

export interface StrapiCard {
  eyebrow?: string
  title: string
  description?: string
  imageUrl?: string
  icon?: string
  link?: string
  badge?: string
  note?: string
  extraNote?: string
}

export interface StrapiFaq {
  question: string
  answer: string
}

export interface StrapiSampleProduct {
  name: string
  brand?: string
  focus?: string
  price: number
  badge?: string
  imageUrl?: string
}

export interface StrapiNutritionPage {
  seo?: StrapiSeo
  heroEyebrow?: string
  heroTitle?: string
  heroSubtitle?: string
  heroImageUrl?: string
  ctaLabel?: string
  ctaLink?: string
  secondaryCtaLabel?: string
  secondaryCtaLink?: string
  trustLine?: string
  trustSubline?: string
  focusAreasEyebrow?: string
  focusAreasTitle?: string
  focusAreasIntro?: string
  focusAreas: StrapiCard[]
  rangeSectionEyebrow?: string
  rangeSectionTitle?: string
  sampleProducts: StrapiSampleProduct[]
  sampleProductsNote?: string
  assurances: StrapiIconLabel[]
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

const toCard = (c: any): StrapiCard => ({
  eyebrow: c.eyebrow,
  title: c.title,
  description: c.description,
  imageUrl: mediaUrl(c.image),
  icon: c.icon,
  link: c.link,
  badge: c.badge,
  note: c.note,
  extraNote: c.extraNote,
})

export async function getNutritionPage(): Promise<StrapiNutritionPage | null> {
  return dedupe("nutrition-page", async () => {
    const data = await fetchSingleType<any>(
      `nutrition-page?populate=heroImage,focusAreas.image,sampleProducts.image,assurances,faqs,seo`
    )
    if (!data) return null

    return {
      seo: toSeo(data.seo),
      heroEyebrow: data.heroEyebrow,
      heroTitle: data.heroTitle,
      heroSubtitle: data.heroSubtitle,
      heroImageUrl: mediaUrl(data.heroImage),
      ctaLabel: data.ctaLabel,
      ctaLink: data.ctaLink,
      secondaryCtaLabel: data.secondaryCtaLabel,
      secondaryCtaLink: data.secondaryCtaLink,
      trustLine: data.trustLine,
      trustSubline: data.trustSubline,
      focusAreasEyebrow: data.focusAreasEyebrow,
      focusAreasTitle: data.focusAreasTitle,
      focusAreasIntro: data.focusAreasIntro,
      focusAreas: (data.focusAreas ?? []).map(toCard),
      rangeSectionEyebrow: data.rangeSectionEyebrow,
      rangeSectionTitle: data.rangeSectionTitle,
      sampleProducts: (data.sampleProducts ?? []).map((p: any) => ({
        name: p.name,
        brand: p.brand,
        focus: p.focus,
        price: p.price,
        badge: p.badge,
        imageUrl: mediaUrl(p.image),
      })),
      sampleProductsNote: data.sampleProductsNote,
      assurances: (data.assurances ?? []).map((a: any) => ({ icon: a.icon, label: a.label, sub: a.sub })),
      faqSectionTitle: data.faqSectionTitle,
      faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}

// =========================
// SERVICE PAGE + CATALOG
// =========================

export interface StrapiServicePage {
  heroEyebrow?: string
  heroTitle?: string
  heroBody?: string
  heroImageUrl?: string
  introTitle?: string
  introSubtitle?: string
  introBody?: string
  searchPlaceholder?: string
  trustStrip: StrapiIconLabel[]
  emptyStateTitle?: string
  emptyStateBody?: string
  clearFiltersLabel?: string
  bookButtonLabel?: string
  bookingTrustNote?: string
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

export async function getServicePage(): Promise<StrapiServicePage | null> {
  return dedupe("service-page", async () => {
    const data = await fetchSingleType<any>(`service-page?populate=heroImage,trustStrip,faqs`)
    if (!data) return null

    return {
      heroEyebrow: data.heroEyebrow,
      heroTitle: data.heroTitle,
      heroBody: data.heroBody,
      heroImageUrl: mediaUrl(data.heroImage),
      introTitle: data.introTitle,
      introSubtitle: data.introSubtitle,
      introBody: data.introBody,
      searchPlaceholder: data.searchPlaceholder,
      trustStrip: (data.trustStrip ?? []).map((t: any) => ({ icon: t.icon, label: t.label, sub: t.sub })),
      emptyStateTitle: data.emptyStateTitle,
      emptyStateBody: data.emptyStateBody,
      clearFiltersLabel: data.clearFiltersLabel,
      bookButtonLabel: data.bookButtonLabel,
      bookingTrustNote: data.bookingTrustNote,
      faqSectionTitle: data.faqSectionTitle,
      faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}

export interface StrapiServiceCatalogItem {
  id: string
  title: string
  description?: string
  shortDescription?: string
  icon?: string
  link?: string
  order: number
  isActive: boolean
  category?: string
  startingPrice?: number
  duration?: string
  badge?: string
  features?: string[]
  imageUrl?: string
}

const toCatalogItem = (d: any): StrapiServiceCatalogItem => ({
  id: d.documentId,
  title: d.title,
  description: d.description,
  shortDescription: d.shortDescription,
  icon: d.icon,
  link: d.link,
  order: d.order ?? 0,
  isActive: d.isActive ?? true,
  category: d.category,
  startingPrice: d.startingPrice,
  duration: d.duration,
  badge: d.badge,
  features: Array.isArray(d.features) ? d.features : undefined,
  imageUrl: mediaUrl(d.image),
})

export async function getServiceCatalogItems(): Promise<StrapiServiceCatalogItem[]> {
  const data = await fetchStrapiList<any>(
    `service-catalog-items?sort=order:asc&filters[isActive][$eq]=true&populate=image`
  )

  return data.map(toCatalogItem)
}

// =========================
// =========================
// OFFERS PAGE
// =========================

export interface StrapiCoupon {
  code: string
  headline: string
  description?: string
}

export interface StrapiFlashDeal {
  productSearchQuery: string
  discountPercent: number
}

export interface StrapiCategoryOffer {
  slug: string
  category: string
  discountLabel?: string
  heroNote?: string
  imageUrl?: string
}

export interface StrapiOfferCampaign {
  name: string
  slug: string
  discountLabel?: string
  /** Medusa product handles, in display order — already split and trimmed. */
  productHandles: string[]
  /** Backend product search used when no curated handles are set. */
  productSearchQuery?: string
  /** Product tag value; when set it wins over handles and search. */
  productTag?: string
  viewAllHref?: string
}

export interface StrapiOffersPage {
  seo?: StrapiSeo
  pageKicker?: string
  pageHeadline?: string
  pageLede?: string
  primaryCtaLabel?: string
  secondaryCtaLabel?: string
  waysTitle?: string
  buyTwoTitle?: string
  buyTwoSubtitle?: string
  codesTitle?: string
  codesIntro?: string
  flashTitle?: string
  heroEyebrow?: string
  heroTitle?: string
  heroSubtitle?: string
  heroCtaLabel?: string
  heroImageUrl?: string
  heroCouponCode?: string
  offerCampaigns: StrapiOfferCampaign[]
  couponsSectionTitle?: string
  coupons: StrapiCoupon[]
  flashDealsTitle?: string
  flashDealsEndsAt?: string
  flashDeals: StrapiFlashDeal[]
  categorySectionTitle?: string
  categoryOffers: StrapiCategoryOffer[]
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

/**
 * Mirrors the live Strapi offers content field-for-field (minus category
 * images, which only exist once seeded in Strapi). Lives here rather than in
 * app/offers/page.tsx because getCategoryOffer() below — and so every
 * /offers/[category] detail page — depends on this same function; a
 * page-local fallback wouldn't reach it, and that route would 404 whenever
 * Strapi is unreachable. Keep in sync with the seed script by hand.
 *
 * No flashDealsEndsAt and no "Ends in N days" notes: the fallback has no real
 * end date to count down to, and a timer that restarts on every visit is a
 * false deadline. The countdown shows only when an editor sets a real one.
 */
/**
 * The Buy 2 Get 1 campaign the mega-menu deal card links to (/offers#buy-2-get-1).
 * Always present on /offers: an editor-managed campaign list in Strapi that
 * predates it would otherwise leave that link landing on nothing.
 */
const BUY_2_GET_1_CAMPAIGN: StrapiOfferCampaign = {
  name: "Buy 2 Get 1 Free",
  slug: "buy-2-get-1",
  discountLabel: "BUY 2 GET 1 FREE",
  productHandles: [],
  // The same tag the automatic Medusa promotion targets, so every product
  // shown here is discounted in the cart (QA BUG-003/004).
  productTag: BUY_2_GET_1_TAG,
  viewAllHref: `/products?tags=${BUY_2_GET_1_TAG}`,
}

function buildFallbackOffersPage(): StrapiOffersPage {
  return {
    heroEyebrow: "Offers",
    heroTitle: "Up to 40% off dog & cat food",
    heroSubtitle: "Coupon codes, flash deals and category-wide discounts, refreshed every week.",
    heroCtaLabel: "Shop the sale",
    offerCampaigns: [BUY_2_GET_1_CAMPAIGN],
    couponsSectionTitle: "Coupon codes",
    coupons: [
      { code: "WELCOME200", headline: "Flat ₹200 off", description: "On your first order above ₹1,499" },
      { code: "FIRST15", headline: "15% off", description: "On your first order, no minimum" },
      { code: "GROOMFREE", headline: "Free grooming kit", description: "On orders above ₹2,999" },
    ],
    flashDealsTitle: "⚡ Flash deals",
    flashDeals: [
      { productSearchQuery: "royal canin", discountPercent: 35 },
      { productSearchQuery: "drools", discountPercent: 30 },
      { productSearchQuery: "puppy", discountPercent: 22 },
      { productSearchQuery: "dental", discountPercent: 20 },
    ],
    categorySectionTitle: "Deals by category",
    categoryOffers: [
      { slug: "dog-food", category: "Dog Food", discountLabel: "Up to 35% off" },
      { slug: "healthcare", category: "Healthcare", discountLabel: "Up to 20% off" },
      { slug: "grooming", category: "Grooming", discountLabel: "Up to 25% off" },
      { slug: "toys", category: "Toys", discountLabel: "Up to 25% off" },
      { slug: "accessories", category: "Accessories", discountLabel: "Up to 15% off" },
    ],
    faqs: [],
  }
}

const withBuy2Get1 = (campaigns: StrapiOfferCampaign[]): StrapiOfferCampaign[] =>
  campaigns.some((c) => c.slug === BUY_2_GET_1_CAMPAIGN.slug)
    ? // A CMS copy keeps its wording, but its products must be the promotion's.
      campaigns.map((c) => (c.slug === BUY_2_GET_1_CAMPAIGN.slug ? { ...BUY_2_GET_1_CAMPAIGN, ...c, productHandles: [], productTag: BUY_2_GET_1_CAMPAIGN.productTag, viewAllHref: BUY_2_GET_1_CAMPAIGN.viewAllHref } : c))
    : [BUY_2_GET_1_CAMPAIGN, ...campaigns]

export async function getOffersPage(): Promise<StrapiOffersPage | null> {
  return dedupe("offers-page", async () => {
    const data = await fetchSingleType<any>(
      `offers-page?populate[heroImage]=true&populate[offerCampaigns]=true&populate[coupons]=true&populate[flashDeals]=true&populate[categoryOffers][populate]=image&populate[faqs]=true&populate[seo]=true`
    )

    if (!data) return buildFallbackOffersPage()
    // Content tagged for another store must not leak in, but a blank /offers is worse than the built-in page.
    if (!belongsToThisStore(data)) return buildFallbackOffersPage()

    return {
      seo: toSeo(data.seo),
      heroEyebrow: data.heroEyebrow,
      heroTitle: data.heroTitle,
      heroSubtitle: data.heroSubtitle,
      pageKicker: data.pageKicker || undefined,
      pageHeadline: data.pageHeadline || undefined,
      pageLede: data.pageLede || undefined,
      primaryCtaLabel: data.primaryCtaLabel || undefined,
      secondaryCtaLabel: data.secondaryCtaLabel || undefined,
      waysTitle: data.waysTitle || undefined,
      buyTwoTitle: data.buyTwoTitle || undefined,
      buyTwoSubtitle: data.buyTwoSubtitle || undefined,
      codesTitle: data.codesTitle || undefined,
      codesIntro: data.codesIntro || undefined,
      flashTitle: data.flashTitle || undefined,
      heroCtaLabel: data.heroCtaLabel,
      heroImageUrl: mediaUrl(data.heroImage),
      heroCouponCode: data.heroCouponCode,
      offerCampaigns: withBuy2Get1((data.offerCampaigns ?? []).map((c: any) => ({
        name: c.name,
        slug: c.slug,
        discountLabel: c.discountLabel,
        productHandles: String(c.productHandles ?? "")
          .split(/[\n,]/)
          .map((h: string) => h.trim())
          .filter(Boolean),
        productSearchQuery: c.productSearchQuery || undefined,
        viewAllHref: c.viewAllHref,
      }))),
      couponsSectionTitle: data.couponsSectionTitle,
      coupons: (data.coupons ?? []).map((c: any) => ({
        code: c.code,
        headline: c.headline,
        description: c.description,
      })),
      flashDealsTitle: data.flashDealsTitle,
      flashDealsEndsAt: data.flashDealsEndsAt,
      flashDeals: (data.flashDeals ?? []).map((d: any) => ({
        productSearchQuery: d.productSearchQuery,
        discountPercent: d.discountPercent,
      })),
      categorySectionTitle: data.categorySectionTitle,
      categoryOffers: (data.categoryOffers ?? []).map((c: any) => ({
        slug: c.slug,
        category: c.category,
        discountLabel: c.discountLabel,
        heroNote: c.heroNote,
        imageUrl: mediaUrl(c.image),
      })),
      faqSectionTitle: data.faqSectionTitle,
      faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}

export async function getCategoryOffer(slug: string): Promise<StrapiCategoryOffer | null> {
  const page = await getOffersPage()
  return page?.categoryOffers.find((c) => c.slug === slug) ?? null
}
// =========================
// ABOUT US PAGE (who we are, our story, mission & vision, pillars)
// =========================
export interface StrapiStorySection {
  title?: string
  body?: string
  imageUrl?: string
}

export interface StrapiMissionVisionItem {
  title: string
  body?: string
}

export interface StrapiPillarItem {
  title: string
  description?: string
  icon?: string
}

export interface StrapiAboutPage {
  seo?: StrapiSeo
  heroEyebrow?: string
  heroTitle?: string
  heroBody?: string
  heroImageUrl?: string
  heroCtaPrimaryLabel?: string
  heroCtaPrimaryLink?: string
  heroCtaSecondaryLabel?: string
  heroCtaSecondaryLink?: string
  storySectionTitle?: string
  storySectionSubtitle?: string
  storySections: StrapiStorySection[]
  missionVisionSectionTitle?: string
  missionVisionSectionSubtitle?: string
  missionVisionItems: StrapiMissionVisionItem[]
  pillarsSectionTitle?: string
  pillars: StrapiPillarItem[]
  closingTitle?: string
  closingBody?: string
  closingCtaPrimaryLabel?: string
  closingCtaPrimaryLink?: string
  closingCtaSecondaryLabel?: string
  closingCtaSecondaryLink?: string
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

const STORE_ENUM = STORE_SLUG.toLowerCase().startsWith("charwaha")
  ? "CHARWAHA"
  : "KUDLZ"

function belongsToThisStore(data: any): boolean {
  return data?.store === STORE_ENUM
}

export async function getAboutPage(): Promise<StrapiAboutPage | null> {
  const data = await fetchStrapiSingle<any>(
    `about-pages?filters[store][slug][$eq]=${STORE_SLUG}&populate[heroImage]=true&populate[storySections][populate]=image&populate[missionVisionItems]=true&populate[pillars]=true&populate[faqs]=true&populate[seo]=true`
  )

  if (!data) return null

  return {
    seo: toSeo(data.seo),
    heroEyebrow: data.heroEyebrow,
    heroTitle: data.heroTitle,
    heroBody: data.heroBody,
    heroImageUrl: mediaUrl(data.heroImage),
    heroCtaPrimaryLabel: data.heroCtaPrimaryLabel,
    heroCtaPrimaryLink: data.heroCtaPrimaryLink,
    heroCtaSecondaryLabel: data.heroCtaSecondaryLabel,
    heroCtaSecondaryLink: data.heroCtaSecondaryLink,
    storySectionTitle: data.storySectionTitle,
    storySectionSubtitle: data.storySectionSubtitle,
    storySections: (data.storySections ?? []).map((s: any) => ({
      title: s.title,
      body: s.body,
      imageUrl: mediaUrl(s.image),
    })),
    missionVisionSectionTitle: data.missionVisionSectionTitle,
    missionVisionSectionSubtitle: data.missionVisionSectionSubtitle,
    missionVisionItems: (data.missionVisionItems ?? []).map((m: any) => ({
      title: m.title,
      body: m.body,
    })),
    pillarsSectionTitle: data.pillarsSectionTitle,
    pillars: (data.pillars ?? []).map((p: any) => ({
      title: p.title,
      description: p.description,
      icon: p.icon,
    })),
    closingTitle: data.closingTitle,
    closingBody: data.closingBody,
    closingCtaPrimaryLabel: data.closingCtaPrimaryLabel,
    closingCtaPrimaryLink: data.closingCtaPrimaryLink,
    closingCtaSecondaryLabel: data.closingCtaSecondaryLabel,
    closingCtaSecondaryLink: data.closingCtaSecondaryLink,
    faqSectionTitle: data.faqSectionTitle,
    faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
  }
}

// =========================
// OUR FOUNDERS PAGE (intro + the founders' photos and bios)
// =========================
export interface StrapiOurFoundersPage {
  seo?: StrapiSeo
  heroEyebrow?: string
  heroTitle?: string
  heroBody?: string
  heroImageUrl?: string
  heroCtaPrimaryLabel?: string
  heroCtaPrimaryLink?: string
  heroCtaSecondaryLabel?: string
  heroCtaSecondaryLink?: string
  teamSectionTitle?: string
  teamSectionSubtitle?: string
  closingTitle?: string
  closingBody?: string
  finalTagline?: string
  closingCtaPrimaryLabel?: string
  closingCtaPrimaryLink?: string
  closingCtaSecondaryLabel?: string
  closingCtaSecondaryLink?: string
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

export async function getOurFoundersPage(): Promise<StrapiOurFoundersPage | null> {
  const data = await fetchStrapiSingle<any>(
    `our-founders-page?populate[heroImage]=true&populate[faqs]=true&populate[seo]=true`
  )

  if (!data) return null
  if (!belongsToThisStore(data)) return null

  return {
    seo: toSeo(data.seo),
    heroEyebrow: data.heroEyebrow,
    heroTitle: data.heroTitle,
    heroBody: data.heroBody,
    heroImageUrl: mediaUrl(data.heroImage),
    heroCtaPrimaryLabel: data.heroCtaPrimaryLabel,
    heroCtaPrimaryLink: data.heroCtaPrimaryLink,
    heroCtaSecondaryLabel: data.heroCtaSecondaryLabel,
    heroCtaSecondaryLink: data.heroCtaSecondaryLink,
    teamSectionTitle: data.teamSectionTitle,
    teamSectionSubtitle: data.teamSectionSubtitle,
    closingTitle: data.closingTitle,
    closingBody: data.closingBody,
    finalTagline: data.finalTagline,
    closingCtaPrimaryLabel: data.closingCtaPrimaryLabel,
    closingCtaPrimaryLink: data.closingCtaPrimaryLink,
    closingCtaSecondaryLabel: data.closingCtaSecondaryLabel,
    closingCtaSecondaryLink: data.closingCtaSecondaryLink,
    faqSectionTitle: data.faqSectionTitle,
    faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
  }
}

// =========================
// TEAM MEMBERS (Our Founders page's photo grid)
// =========================

export interface StrapiTeamMember {
  id: number
  name: string
  role?: string
  bio?: string
  photoUrl?: string
}

/**
 * A real collection type (unlike the rest of the About page, which is one
 * singleType row) so an admin can add, reorder or retire a team member
 * without touching any other field on the page.
 */
export async function getTeamMembers(): Promise<StrapiTeamMember[]> {
  const data = await fetchStrapiList<any>(
    `team-members?sort=displayOrder:asc&filters[store][$eq]=${STORE_ENUM}&filters[active][$eq]=true&populate=photo`
  )

  return data.map((m: any) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    bio: m.bio,
    photoUrl: mediaUrl(m.photo),
  }))
}

// =========================
// CONTACT PAGE
// =========================

export interface StrapiContactPage {
  seo?: StrapiSeo
  title?: string
  description?: string
  formHeading?: string
  formIntro?: string
  serviceHeading?: string
  serviceSubtitle?: string
  phone?: string
  email?: string
  whatsappNumber?: string
  address?: string
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

/**
 * `contact-page` is a collectionType with one entry per brand — the store
 * filter (a relation to Store, matched on slug) narrows it to this site's entry.
 */
export async function getContactPage(): Promise<StrapiContactPage | null> {
  const data = await fetchStrapiSingle<any>(`contact-pages?filters[store][slug][$eq]=${STORE_SLUG}&populate=faqs`)

  if (!data) return null

  return {
    title: data.title,
    description: data.description,
    formHeading: data.formHeading,
    formIntro: data.formIntro,
    serviceHeading: data.serviceHeading,
    serviceSubtitle: data.serviceSubtitle,
    phone: data.phone,
    email: data.email,
    whatsappNumber: data.whatsappNumber,
    address: data.address,
    faqSectionTitle: data.faqSectionTitle,
    faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
  }
}

/**
 * The Contact page's SEO block, read on its own. The field is new, and a request that
 * populates a field the running Strapi does not have yet fails as a whole; fetched
 * separately, that just means no SEO yet and never touches the page content.
 */
export async function getContactSeo(): Promise<StrapiSeo | undefined> {
  const data = await dedupe("contact-seo", () =>
    fetchStrapiSingle<any>(`contact-pages?filters[store][slug][$eq]=${STORE_SLUG}&populate[seo]=true`)
  )
  return toSeo(data?.seo)
}
// =========================
// LEARN PAGE
// =========================

export interface StrapiArticle {
  title: string
  slug: string
  excerpt?: string
  content?: string
  category?: string
  coverImageUrl?: string
  order: number
  /** Strapi Blog Post SEO block; the content team's built-in guides have none. */
  seo?: StrapiSeo
}

export interface StrapiLifeStageCard {
  stageId: string
  species: string
  label: string
  description?: string
  focusAreas: string[]
  imageUrl?: string
  href?: string
}


export interface StrapiQuestionTopic {
  title: string
  description?: string
  species: string
  category?: string
  readingTime?: string
  imageUrl?: string
  href?: string
}


export interface StrapiComparisonRow {
  area: string
  dogValue?: string
  catValue?: string
}

export interface StrapiLearnPage {
  copy: Partial<Record<keyof CareCopy, string>>
  shorts: CareShort[]
  seo?: StrapiSeo
  heroImageUrl?: string
  relatedArticlesEyebrow?: string
  relatedArticlesHeading?: string
  comparisonRows: StrapiComparisonRow[]
  lifeStages: StrapiLifeStageCard[]
  questionTopics: StrapiQuestionTopic[]
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

/**
 * Kudlz's guides: the Blog Posts collection, this store's entries only (the
 * collection is shared with Charwaha). They feed /blog, /kudlz-care and every
 * guide page.
 */
export async function getBlogPosts(): Promise<StrapiArticle[]> {
  return dedupe("blog-posts", async () => {
    const data = await fetchStrapiList<any>(
      `blog-posts?sort=order:asc&pagination[pageSize]=100&filters[store][slug][$eq]=${STORE_SLUG}&populate[coverImage]=true&populate[seo]=true`,
    )
    return data.map(toArticle)
  })
}

/** The KUDLZ Care text fields that are plain strings on the Strapi entry. */
const CARE_COPY_KEYS = Object.keys(CARE_COPY) as (keyof CareCopy)[]

const toArticle = (d: any): StrapiArticle => ({
  title: d.title,
  slug: d.slug || slugify(d.title),
  excerpt: d.excerpt,
  content: d.content,
  category: d.category,
  coverImageUrl: mediaUrl(d.coverImage),
  order: d.order ?? 0,
  seo: toSeo(d.seo),
})

const linesOf = (text?: string): string[] =>
  (text ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)

export async function getLearnPage(): Promise<StrapiLearnPage | null> {
  /*
   * The section is called KUDLZ Care now, but the Strapi content type is still
   * `health-wellness-page`. The UID is deliberately left alone: entries are
   * keyed to it, so renaming it would orphan the existing content rather than
   * move it. Treat the name here as the CMS's internal id, not as a label.
   */
  return dedupe("health-wellness-page", async () => {
    const data = await fetchSingleType<any>(
      `health-wellness-page?populate=heroImage,shorts.videoFile,shorts.poster,seo.metaImage,lifeStages.image,questionTopics.image,comparisonRows,faqs`
    )

    if (!data) return null

    return {
      copy: Object.fromEntries(
        CARE_COPY_KEYS.map((k) => [k, typeof data[k] === "string" ? data[k].trim() : ""]).filter(([, v]) => v),
      ),
      shorts: (data.shorts ?? [])
        .map((v: any) => ({
          title: v.title,
          youtubeUrl: v.youtubeUrl?.trim() || undefined,
          videoUrl: mediaUrl(v.videoFile),
          posterUrl: mediaUrl(v.poster),
        }))
        .filter((v: CareShort) => v.title && (youtubeId(v.youtubeUrl) || v.videoUrl)),
      seo: toSeo(data.seo),
      heroImageUrl: mediaUrl(data.heroImage),
      relatedArticlesEyebrow: data.relatedArticlesEyebrow,
      relatedArticlesHeading: data.relatedArticlesHeading,
      comparisonRows: (data.comparisonRows ?? []).map((r: any) => ({
        area: r.area,
        dogValue: r.dogValue,
        catValue: r.catValue,
      })),
      lifeStages: (data.lifeStages ?? []).map((s: any) => ({
        stageId: s.stageId,
        species: s.species,
        label: s.label,
        description: s.description,
        focusAreas: linesOf(s.focusAreas),
        imageUrl: mediaUrl(s.image),
        href: s.href,
      })),
      questionTopics: (data.questionTopics ?? []).map((q: any) => ({
        title: q.title,
        description: q.description,
        species: q.species,
        category: q.category,
        readingTime: q.readingTime,
        imageUrl: mediaUrl(q.image),
        href: q.href,
      })),
      faqSectionTitle: data.faqSectionTitle,
      faqs: (data.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}


// =========================
// PET CARE JOURNAL (/blog)
// =========================

export interface StrapiBlogPage {
  copy: Partial<Record<keyof BlogCopy, string>>
  ctaLinks: BlogLink[]
  seo?: StrapiSeo
}

const BLOG_COPY_KEYS = Object.keys(BLOG_COPY) as (keyof BlogCopy)[]

/** The words around the journal's guides. The guides are the KUDLZ Care articles (see getLearnPage). */
export async function getBlogPage(): Promise<StrapiBlogPage | null> {
  return dedupe("blog-page", async () => {
    const data = await fetchSingleType<any>(`blog-page?populate=ctaLinks,seo.metaImage`)
    if (!data) return null

    return {
      copy: Object.fromEntries(
        BLOG_COPY_KEYS.map((k) => [k, typeof data[k] === "string" ? data[k].trim() : ""]).filter(([, v]) => v),
      ),
      ctaLinks: (data.ctaLinks ?? []).filter((l: any) => l?.label && l?.url).map(toLink),
      seo: toSeo(data.seo),
    }
  })
}

// =========================
// STORE (brand identity)
// =========================

/**
 * Brand identity now lives on the Store content type, which replaced the old
 * site-setting type — keeping both meant the brand name and socials were
 * editable in two places and would drift apart. Social links arrive as a
 * repeatable component and are flattened here for convenience.
 */
export interface StrapiStore {
  name?: string
  slug?: string
  tagline?: string
  description?: string
  copyrightText?: string
  contactEmail?: string
  contactPhone?: string
  whatsappNumber?: string
  websiteUrl?: string
  logoUrl?: string
  seo?: {
    metaTitle?: string
    metaDescription?: string
    keywords?: string
    canonicalUrl?: string
    noIndex?: boolean
  }
  socialLinks: { platform: string; url: string }[]
  /** Convenience lookups for the platforms the footer renders directly. */
  socialInstagram?: string
  socialFacebook?: string
  socialYoutube?: string
  legalEntity?: StrapiLegalEntity
  cookieBanner?: StrapiCookieBanner
  /** The reassurance strip (Authentic Products, Fast Delivery, ...) reused across category, breed and account pages. */
}

/** Registered-business details shown at the foot of the legal pages. One set per brand, edited on Store. */
export interface StrapiLegalEntity {
  legalEntityName?: string
  registeredOffice?: string
  grievanceOfficerName?: string
  grievanceEmail?: string
  gstin?: string
  registrationNumber?: string
}

/** Wording for the cookie-consent banner. The four categories are fixed in code — only their text is editable. */
export interface StrapiCookieBanner {
  title?: string
  body?: string
  acceptAllLabel?: string
  rejectLabel?: string
  manageLabel?: string
  saveLabel?: string
  necessaryTitle?: string
  necessaryDescription?: string
  functionalTitle?: string
  functionalDescription?: string
  analyticsTitle?: string
  analyticsDescription?: string
  advertisingTitle?: string
  advertisingDescription?: string
}

export async function getStore(): Promise<StrapiStore | null> {
  const data = await dedupe("store", () =>
    fetchStrapiSingle<any>(
      `stores?filters[slug][$eq]=${STORE_SLUG}&populate=socialLinks&populate=logo&populate=seo&populate=legalEntity&populate=cookieBanner`
    )
  )

  // Kudlz's own built-in identity stands in for a missing entry or a blank field.
  // Another brand's build has no such defaults, so a missing entry stays null there.
  const fallback = STORE_SLUG === STORE_FALLBACK.slug ? STORE_FALLBACK : null
  if (!data && !fallback) return null

  const cmsLinks: { platform: string; url: string }[] = (data?.socialLinks ?? []).map(
    (l: any) => ({ platform: l.platform, url: l.url })
  )
  const socialLinks = cmsLinks.length ? cmsLinks : fallback?.socialLinks ?? []

  const byPlatform = (name: string) =>
    socialLinks.find((l) => l.platform === name)?.url

  return {
    name: data?.name || fallback?.name,
    slug: data?.slug || fallback?.slug,
    tagline: data?.tagline,
    description: data?.description,
    copyrightText: data?.copyrightText,
    contactEmail: data?.contactEmail || fallback?.contactEmail,
    contactPhone: data?.contactPhone || fallback?.contactPhone,
    whatsappNumber: data?.whatsappNumber || fallback?.whatsappNumber,
    websiteUrl: data?.websiteUrl || fallback?.websiteUrl,
    logoUrl: mediaUrl(data?.logo),
    seo: data?.seo ?? undefined,
    socialLinks,
    socialInstagram: byPlatform("instagram"),
    socialFacebook: byPlatform("facebook"),
    socialYoutube: byPlatform("youtube"),
    legalEntity: data?.legalEntity ?? undefined,
    cookieBanner: data?.cookieBanner ?? undefined,
  }
}

// =========================
// LEGAL PAGES (Privacy Policy, Terms & Conditions, Cookie Policy)
// =========================

export interface StrapiLegalSection {
  heading: string
  body?: string
  listItems: string[]
  /** Paragraphs shown after the list. */
  closingText?: string
}

export interface StrapiLegalPage {
  pageTitle?: string
  effectiveDate?: string
  sections: StrapiLegalSection[]
}

const toLegalSections = (list: any[] | undefined): StrapiLegalSection[] =>
  (list ?? []).map((s: any) => ({
    heading: s.heading,
    body: s.body || undefined,
    listItems: linesOf(s.listItems),
    closingText: s.closingText || undefined,
  }))

export async function getPrivacyPolicyPage(): Promise<StrapiLegalPage | null> {
  return dedupe("privacy-policy-page", async () => {
    const data = await fetchSingleType<any>("privacy-policy-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export async function getTermsPage(): Promise<StrapiLegalPage | null> {
  return dedupe("terms-page", async () => {
    const data = await fetchSingleType<any>("terms-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export async function getCookiePolicyPage(): Promise<StrapiLegalPage | null> {
  return dedupe("cookie-policy-page", async () => {
    const data = await fetchSingleType<any>("cookie-policy-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export async function getDisclaimerPage(): Promise<StrapiLegalPage | null> {
  return dedupe("disclaimer-page", async () => {
    const data = await fetchSingleType<any>("disclaimer-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export async function getGrievanceRedressalPage(): Promise<StrapiLegalPage | null> {
  return dedupe("grievance-redressal-page", async () => {
    const data = await fetchSingleType<any>("grievance-redressal-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export interface StrapiFaqRow {
  question: string
  answer: string
  category: string
  order: number
}

/** Every published FAQ, from the FAQ collection. Grouping and ordering are done by the page. */
export async function getFaqs(): Promise<StrapiFaqRow[]> {
  return dedupe("faqs", async () => {
    const rows = await fetchStrapiList<any>(
      `faqs?filters[store][slug][$eq]=${STORE_SLUG}&pagination[pageSize]=200&sort[0]=order:asc&sort[1]=createdAt:asc`
    )
    return (rows ?? [])
      .filter((r: any) => r.question && r.answer)
      .map((r: any) => ({ question: r.question, answer: r.answer, category: r.category, order: r.order ?? 0 }))
  })
}

export async function getShippingPolicyPage(): Promise<StrapiLegalPage | null> {
  return dedupe("shipping-policy-page", async () => {
    const data = await fetchSingleType<any>("shipping-policy-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

export async function getReturnExchangePolicyPage(): Promise<StrapiLegalPage | null> {
  return dedupe("return-exchange-policy-page", async () => {
    const data = await fetchSingleType<any>("return-exchange-policy-page?populate=sections")
    if (!data) return null
    return {
      pageTitle: data.pageTitle,
      effectiveDate: data.effectiveDate,
      sections: toLegalSections(data.sections),
    }
  })
}

// =========================
// HEADER / FOOTER
// =========================

export interface StrapiFooterColumn {
  title: string
  links: { label: string; url: string }[]
}
export interface StrapiFooter {
  columns: StrapiFooterColumn[]
}

/**
 * The footer link columns for this store (SHOP, CUSTOMER CARE, ...), editable in
 * Strapi under Footer. Only the columns are read: the logo, social links, partner
 * card and legal row stay in components/Footer.tsx. Returns null when there is no
 * entry, so the footer falls back to its built-in columns.
 */
export async function getFooter(): Promise<StrapiFooter | null> {
  const data = await dedupe("footer", () =>
    fetchStrapiSingle<any>(
      `footers?filters[store][slug][$eq]=${STORE_SLUG}&populate[columns][populate]=links`
    )
  )

  if (!data) return null

  return {
    columns: (data.columns ?? []).map((c: any) => ({
      title: c.title,
      links: (c.links ?? []).map(toLink),
    })),
  }
}

export interface StrapiHeader {
  logoUrl?: string
  logoTagline?: string
  accountLabel?: string
  cartLabel?: string
  deliveryLocationLabel?: string
  searchPlaceholder?: string
  ctaLabel?: string
  ctaUrl?: string
  navLinks: { label: string; url: string }[]
  searchSuggestions: string[]
}

export async function getHeader(): Promise<StrapiHeader | null> {
  const data = await dedupe("header", () =>
    fetchStrapiSingle<any>(
      `headers?filters[store][slug][$eq]=${STORE_SLUG}&populate=navLinks&populate=searchSuggestions&populate=logo`
    )
  )

  if (!data) return null

  return {
    logoUrl: mediaUrl(data.logo),
    logoTagline: data.logoTagline,
    accountLabel: data.accountLabel,
    cartLabel: data.cartLabel,
    deliveryLocationLabel: data.deliveryLocationLabel,
    searchPlaceholder: data.searchPlaceholder,
    ctaLabel: data.ctaLabel,
    ctaUrl: data.ctaUrl,
    navLinks: (data.navLinks ?? []).map(toLink),
    searchSuggestions: (data.searchSuggestions ?? []).map((s: any) => s.text),
  }
}


// =========================
// SHOP BY BREED PAGE
// =========================

/**
 * A breed as the storefront renders it: the local registry entry from
 * lib/breeds.ts, with any words and pictures the CMS supplies laid over it.
 *
 * The split is deliberate and it matters. Strapi owns PRESENTATION — name,
 * tagline, hero copy, photo, traits, health notes, which rails to show.
 * lib/breeds.ts owns CATALOGUE MATCHING — matchTags, keywords, sizeClass — and
 * the CMS cannot touch those. An editor who renamed a matchTag would empty a
 * breed page with no error and no clue as to why; an editor who rewrites the
 * hero copy changes exactly what they expected to change.
 */
export interface StrapiBreedPage {
  kicker?: string
  dogSectionHeading?: string
  dogSectionBlurb?: string
  catSectionHeading?: string
  catSectionBlurb?: string
  missingBreedHeading?: string
  missingBreedText?: string
  pageTitle?: string
  pageIntro?: string
  breeds: BreedProfile[]
  /** True when every breed came from lib/breeds.ts because the CMS had none. */
  isFallback: boolean
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

const toBreedOverride = (d: any): Partial<BreedProfile> & { slug: string } => ({
  slug: slugify(d.slug ?? ""),
  name: d.name || undefined,
  tagline: d.tagline || undefined,
  heroTitle: d.heroTitle || undefined,
  heroBody: d.heroBody || undefined,
  imageUrl: mediaUrl(d.heroImage),
  traits: linesOf(d.traits),
  healthFocus: (d.healthFocus ?? [])
    .filter((c: any) => c?.title)
    .map((c: any) => ({ title: c.title, body: c.description ?? "" })),
  brands: linesOf(d.recommendedBrands),
  sections: linesOf(d.sections) as BreedProfile["sections"],
  species: d.species === "cat" ? "cat" : "dog",
})

/** CMS value wins only when it is actually present — an empty CMS field must not blank the page. */
const mergeBreed = (
  base: BreedProfile,
  override: Partial<BreedProfile>
): BreedProfile => ({
  ...base,
  name: override.name ?? base.name,
  tagline: override.tagline ?? base.tagline,
  heroTitle: override.heroTitle ?? base.heroTitle,
  heroBody: override.heroBody ?? base.heroBody,
  // Except the image: the bundled illustrated set wins so every breed matches (see resolveBreeds in petMenu.ts).
  imageUrl: base.imageUrl ?? override.imageUrl,
  traits: override.traits?.length ? override.traits : base.traits,
  healthFocus: override.healthFocus?.length ? override.healthFocus : base.healthFocus,
  brands: override.brands?.length ? override.brands : base.brands,
  sections: override.sections?.length ? override.sections : base.sections,
})

export async function getShopByBreedPage(): Promise<StrapiBreedPage> {
  return dedupe("shop-by-breed-page", async () => {
    const data = await fetchSingleType<any>(
      `shop-by-breed-page?populate[breeds][populate][heroImage]=true&populate[breeds][populate][healthFocus]=true&populate[faqs]=true`
    )

    const usable = data && belongsToThisStore(data) ? data : null
    const overrides = (usable?.breeds ?? []).map(toBreedOverride)

    /*
     * The registry drives the ORDER and the membership of the directory, and
     * the CMS layers onto it. A CMS breed with no registry entry is skipped
     * rather than rendered: it would have no matchTags, so its page would show
     * nothing but generic products under a breed's name.
     */
    const breeds = BREED_PROFILES.map((profile) => {
      const override = overrides.find(
        (o: { slug: string }) => o.slug === profile.slug
      )
      return override ? mergeBreed(profile, override) : profile
    })
    // a breed's photo can be swapped in Page Text "Shop by need" (picture shop-by-need.breed-photo.<slug>)
    const img = await getPageImage("shop-by-need")

    return {
      kicker: usable?.kicker || undefined,
      dogSectionHeading: usable?.dogSectionHeading || undefined,
      dogSectionBlurb: usable?.dogSectionBlurb || undefined,
      catSectionHeading: usable?.catSectionHeading || undefined,
      catSectionBlurb: usable?.catSectionBlurb || undefined,
      missingBreedHeading: usable?.missingBreedHeading || undefined,
      missingBreedText: usable?.missingBreedText || undefined,
      pageTitle: usable?.pageTitle || "Shop by need",
      pageIntro:
        usable?.pageIntro ||
        "Every breed has its own little quirks, from coats that tangle to noses that lead the way. Choose yours to find products suited to their everyday needs.",
      breeds: breeds.map((b) => ({ ...b, imageUrl: img(`shop-by-need.breed-photo.${b.slug}`, b.imageUrl ?? "") || undefined })),
      isFallback: overrides.length === 0,
      faqSectionTitle: usable?.faqSectionTitle,
      faqs: (usable?.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}

export async function getBreedPage(slug: string): Promise<BreedProfile | null> {
  const page = await getShopByBreedPage()
  return page.breeds.find((b) => b.slug === slugify(slug)) ?? null
}

// =========================
// SHOP BY BRAND PAGE
// =========================

export interface StrapiHelpLink {
  title: string
  text?: string
  url: string
}

export interface StrapiBrandPage {
  seo?: StrapiSeo
  kicker?: string
  helpHeading?: string
  helpLinks?: StrapiHelpLink[]
  pageTitle?: string
  pageIntro?: string
  brands: Brand[]
  /** True when every brand came from lib/brands.ts because the CMS had none. */
  isFallback: boolean
  faqSectionTitle?: string
  faqs: StrapiFaq[]
}

const toBrandOverride = (d: any): Partial<Brand> & { slug: string } => ({
  slug: slugify(d.slug ?? ""),
  name: d.name || undefined,
  tagline: d.tagline || undefined,
  origin: d.origin || undefined,
  description: d.description || undefined,
  specialty: d.specialty || undefined,
  badge: d.badge || undefined,
  logo: mediaUrl(d.logo) || undefined,
  tint: d.tint || undefined,
  accent: d.accent || undefined,
})

/** CMS value wins only when it is actually present — an empty CMS field must not blank the page. */
const mergeBrand = (base: Brand, override: Partial<Brand>): Brand => ({
  ...base,
  name: override.name ?? base.name,
  tagline: override.tagline ?? base.tagline,
  origin: override.origin ?? base.origin,
  description: override.description ?? base.description,
  specialty: override.specialty ?? base.specialty,
  badge: override.badge ?? base.badge,
  logo: override.logo ?? base.logo,
  tint: override.tint ?? base.tint,
  accent: override.accent ?? base.accent,
})

export async function getShopByBrandPage(): Promise<StrapiBrandPage> {
  return dedupe("shop-by-brand-page", async () => {
    const data = await fetchSingleType<any>(
      `shop-by-brand-page?populate[brands][populate][logo]=true&populate[helpLinks]=true&populate[faqs]=true&populate[seo]=true`
    )

    const usable = data && belongsToThisStore(data) ? data : null
    const overrides = (usable?.brands ?? []).map(toBrandOverride)

    /*
     * The registry's brands first, with the CMS words and pictures layered on.
     * A brand added in Strapi that the registry does not know is listed too,
     * after them: its pets and categories come from the live catalogue
     * (lib/liveBrands.ts), and it shows only once products carrying its name
     * are listed, so a brand can be added from Strapi without a code change.
     */
    const brandsList = BRAND_REGISTRY.map((profile) => {
      const override = overrides.find((o: { slug: string }) => o.slug === profile.slug)
      return override ? mergeBrand(profile, override) : profile
    })
    for (const o of overrides) {
      if (!o.slug || !o.name || brandsList.some((b) => b.slug === o.slug)) continue
      brandsList.push({
        ...o,
        name: o.name,
        pets: [],
        categories: [],
        tagline: o.tagline ?? "",
        description: o.description ?? "",
        specialty: o.specialty ?? o.tagline ?? "",
      })
    }

    return {
      seo: toSeo(usable?.seo),
      kicker: usable?.kicker || undefined,
      helpHeading: usable?.helpHeading || undefined,
      helpLinks: (usable?.helpLinks ?? []).map((l: any) => ({ title: l.title, text: l.text, url: l.url })),
      pageTitle: usable?.pageTitle || "Shop by Brand",
      pageIntro:
        usable?.pageIntro ||
        "Trusted names in pet nutrition, wellness, and everyday care, all in one place.",
      brands: brandsList,
      isFallback: overrides.length === 0,
      faqSectionTitle: usable?.faqSectionTitle,
      faqs: (usable?.faqs ?? []).map((f: any) => ({ question: f.question, answer: f.answer })),
    }
  })
}

/**
 * ============================================================
 * PER-HANDLE SEO CONTENT — Category SEO / Product SEO
 * ============================================================
 *
 * Both content types share this exact shape: editable `seo` metadata, an SEO
 * copy block and a repeatable FAQ list, keyed by a handle rather than living
 * on a page-oriented singleType. A handle with no entry in Strapi is the
 * normal case (most categories and products won't have one), so every field
 * here is optional and every caller falls back to what it already had.
 */
export interface StrapiSeo {
  metaTitle?: string
  metaDescription?: string
  keywords?: string
  ogImageUrl?: string
  canonicalUrl?: string
  noIndex?: boolean
}

export interface StrapiFaqEntry {
  question: string
  answer: string
}

export interface StrapiHandleSeo {
  seo?: StrapiSeo
  seoContent?: string
  faqs: StrapiFaqEntry[]
  /** Category SEO only. */
  heroIntro?: string
}

const toSeo = (d: any): StrapiSeo | undefined =>
  d
    ? {
        metaTitle: d.metaTitle,
        metaDescription: d.metaDescription,
        keywords: d.keywords,
        ogImageUrl: mediaUrl(d.metaImage),
        canonicalUrl: d.canonicalUrl,
        noIndex: d.noIndex,
      }
    : undefined

const toFaqs = (list: any[] | undefined): StrapiFaqEntry[] =>
  (list ?? []).map((f) => ({ question: f.question, answer: f.answer }))

/**
 * Both SEO types are shared with Charwaha and a handle is only unique per
 * store (the CMS enforces the pair), so every read filters on `store` as well
 * as the handle — otherwise a handle both brands use ("dog", a product both
 * sell) could render the other brand's copy. `belongsToThisStore` re-checks
 * the row, the same belt-and-braces the Offers and Shop by Need pages use.
 *
 * `populate[faqs]=true`, not `populate=faqs`: Strapi 5 rejects a query that
 * mixes the object and string populate forms with a 400, which fetchStrapiSingle
 * reads as "no entry" — so every entry was silently ignored.
 *
 * Deduped because generateMetadata and the page body ask for the same handle
 * on one render, and strapiFetch's timeout signal opts every Strapi call out
 * of Next's own fetch deduplication.
 */
async function fetchHandleSeo(
  collection: "category-seos" | "product-seos",
  handleField: "categoryHandle" | "productHandle",
  handle: string,
): Promise<any | null> {
  return dedupe(`${collection}:${handle}`, async () => {
    const data = await fetchStrapiSingle<any>(
      `${collection}?filters[${handleField}][$eq]=${encodeURIComponent(handle)}&filters[store][$eq]=${STORE_ENUM}&populate[seo][populate]=metaImage&populate[faqs]=true`,
    )
    return data && belongsToThisStore(data) ? data : null
  })
}

/** /dog, /cat, /shop-by-need/[slug], /shop-by-brand/[slug] — keyed by that route's own slug. */
export async function getCategorySeo(
  categoryHandle: string,
): Promise<StrapiHandleSeo | null> {
  const data = await fetchHandleSeo("category-seos", "categoryHandle", categoryHandle)
  if (!data) return null

  return {
    seo: toSeo(data.seo),
    seoContent: data.seoContent,
    faqs: toFaqs(data.faqs),
    heroIntro: data.heroIntro,
  }
}

/** /product/[handle] — keyed by the product's Medusa handle. */
export async function getProductSeo(
  productHandle: string,
): Promise<StrapiHandleSeo | null> {
  const data = await fetchHandleSeo("product-seos", "productHandle", productHandle)
  if (!data) return null

  return {
    seo: toSeo(data.seo),
    seoContent: data.seoContent,
    faqs: toFaqs(data.faqs),
  }
}
