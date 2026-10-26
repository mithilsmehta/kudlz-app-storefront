import NativeFooter from "@/components/zip-reference/NativeFooter"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { bodyFont, displayFont } from "@/lib/fonts"
import "./globals.css"
import { AuthProvider } from "@/context/AuthContext"
import { CartProvider } from "@/context/CartContext"
import { WishlistProvider } from "@/context/WishlistContext"
import { ActivePetProvider } from "@/context/ActivePetContext"
import { ConsentProvider } from "@/context/ConsentContext"
import { ChatProvider } from "@/context/ChatContext"
import ChatLauncher from "@/components/chat/ChatLauncher"
import PetThemeSwitch from "@/components/PetThemeSwitch"
import PetVisionFilters from "@/components/PetVisionFilters"
import PointerEffects from "@/components/PointerEffects"
import ChatWidget from "@/components/chat/ChatWidget"
import AccountDesignFrame from "@/components/account/AccountDesignFrame"
import ProfileChrome from "@/components/ProfileChrome"
import TopNav from "@/components/TopNav"
import { ArrowRight } from "@/components/icons"
import TabBar from "@/components/TabBar"
import Footer from "@/components/Footer"
import DeliveryLocation from "@/components/delivery/DeliveryLocation"
import MobileCartButton from "@/components/MobileCartButton"
import MobileNav from "@/components/MobileNav"
import MobileSearchBar from "@/components/search/MobileSearchBar"
import CookieBanner from "@/components/cookie-consent/CookieBanner"
import ConsentScripts from "@/components/cookie-consent/ConsentScripts"
import { getMenuCounts } from "@/lib/api"
import {
  getFooter,
  getHeader,
  getHomePage,
  getStore,
  getDogsPage,
  getCatsPage,
} from "@/lib/strapi"
import { SiteContentProvider } from "@/components/SiteContentProvider"
import JsonLd from "@/components/seo/JsonLd"
import Loader from "@/components/Loader"
import { organizationSchema, websiteSchema, absoluteUrl } from "@/lib/seo/schema"
import { IS_NON_PRODUCTION_HOST, SITE_URL } from "@/lib/seo/siteUrl"

/**
 * Page metadata comes from the Store entry's SEO component so the title and
 * description are editable in Strapi rather than hardcoded here. The literals
 * below are the fallback for an unreachable CMS or an unfilled SEO field.
 */
/**
 * Sitewide display face for headings (.kudlz-heading / .dog-heading /
 * .cat-heading all read this --font-display variable, falling back to
 * Georgia if it's ever unset). Was previously loaded only inside app/dog and
 * app/cat via their own wrapper divs; now set once here so every page's
 * headings — not just those two — get the same warm rounded face instead of
 * the old Georgia serif.
 */
const FALLBACK_TITLE = "Kudlz Pet Store | Everything Your Pet Needs"
const FALLBACK_DESCRIPTION =
  "Kudlz Pet Store is an Indian pet store for dogs and cats: food, treats, toys and grooming essentials, delivered across India."

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore()

  const brandName = store?.name || "KUDLZ"
  const title = store?.seo?.metaTitle || FALLBACK_TITLE
  const description =
    store?.seo?.metaDescription || store?.tagline || FALLBACK_DESCRIPTION

  return {
    title: {
      default: title,
      template: `%s | ${brandName}`,
    },
    description,
    keywords: store?.seo?.keywords,
    robots: store?.seo?.noIndex || IS_NON_PRODUCTION_HOST ? { index: false, follow: false } : undefined,
    alternates: store?.seo?.canonicalUrl
      ? { canonical: store.seo.canonicalUrl }
      : undefined,
    metadataBase: new URL(SITE_URL),
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  /*
   * Fetched here rather than in each component: the values then land in the
   * server-rendered HTML instead of appearing after hydration, and Strapi sees
   * one request per page load instead of one per component.
   *
   * lib/strapi.ts fetches with a 60s revalidate window, so an edit published in
   * Strapi is live within a minute — no rebuild, no revalidation webhook.
   * That is why this file is load-bearing: dropping the provider does not throw,
   * it just makes every component fall through to its hardcoded fallback, which
   * is indistinguishable from the CMS being empty.
   */
  const [homePage, store, header, footer, dogsPage, catsPage, menuCounts] =
    await Promise.all([
      getHomePage(),
      getStore(),
      getHeader(),
      getFooter(),
      getDogsPage(),
      getCatsPage(),
      /*
       * Mega menu product counts. Not from Strapi — this one comes from Medusa,
       * and it is fetched here for the same reason as the rest: TopNav needs it
       * in the first HTML. Pruning the menu after hydration would flash eighty
       * taxonomy entries and then remove half of them, which is more jarring
       * than the phantom entries it fixes.
       *
       * `getMenuCounts` returns null rather than throwing, so a Medusa blip
       * degrades to "show every entry" instead of taking the whole layout down.
       */
      getMenuCounts(),
    ])

  const brandName = store?.name || "KUDLZ"

  return (
    // suppressHydrationWarning: the script below sets data-pet before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Applies the saved Dog / Cat theme before first paint (key from ActivePetContext). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var v=localStorage.getItem("kudlz_pet_view");if(v==="dogs"||v==="cats")document.documentElement.dataset.pet=v}catch(e){}`,
          }}
        />
      </head>
      {/* Extensions like Grammarly add attributes to <body> before hydration. */}
      <body
        suppressHydrationWarning
        className={`${displayFont.variable} ${bodyFont.variable} flex min-h-screen flex-col bg-[var(--kudlz-bg)] font-sans`}
      >
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-kudlz-primary focus:shadow-lg">
          Skip to content
        </a>
        <PetVisionFilters />
        <PointerEffects />
        <Loader />
        <JsonLd
          data={[
            organizationSchema({
              name: brandName,
              url: absoluteUrl("/"),
              logoUrl: store?.logoUrl,
              contactEmail: store?.contactEmail,
              contactPhone: store?.contactPhone,
              sameAs: (store?.socialLinks ?? []).map((link) => link.url),
            }),
            websiteSchema({
              name: brandName,
              url: absoluteUrl("/"),
              searchPath: "/search?q={search_term_string}",
            }),
          ]}
        />
        <ConsentProvider>
        <SiteContentProvider
          content={{ homePage, store, header, dogsPage, catsPage, menuCounts }}
        >
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <ActivePetProvider>
                <ChatProvider>
                  <ProfileChrome>
                  {/* Charwaha announcement bar; scrolls away while TopNav stays sticky. */}
                  <div className="bg-[#00025a] text-white">
                    <div className="kudlz-container flex min-h-9 items-center justify-between gap-4 py-2 text-[12px] md:text-[13px]">
                      <p className="min-w-0">
                        KUDLZ is part of <b className="font-bold">Charwaha</b>
                        <span className="max-sm:hidden">, a family of animal care brands</span>.
                      </p>
                      <Link href="/#charwaha" className="group inline-flex shrink-0 items-center gap-1.5 font-bold text-kudlz-coral hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral">
                        Know more<span className="max-sm:hidden">about Charwaha</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  <TopNav />
                  {/*
                    Mobile only — md+ gets its own compact copy inline in
                    TopNav, beside the logo. TopNav itself is desktop-only
                    (`hidden md:block`), and the mobile header is rendered
                    per-page rather than from a shared layout component, so
                    this is the one place that reaches every page on a phone.
                  */}
                  <div className="kudlz-container space-y-2.5 pt-3 md:hidden">
                    {/*
                      MENU + DELIVERY, one row.

                      The hamburger goes here rather than in a header of its
                      own because this block is already the only chrome that
                      reaches every page on a phone — TopNav is `hidden
                      md:block`, so below 768px the six category links it
                      carries had no route at all, and a trigger on the home
                      page alone would not have fixed that.

                      `min-w-0` on the location: it holds a two-line address
                      once a pincode resolves, and without it the flex row
                      refuses to shrink it and the button gets squeezed
                      instead.
                    */}
                    <div className="relative flex items-center gap-1.5 sm:gap-2.5">
                      <MobileNav />
                      <div className="min-w-0 flex-1">
                        {/* Compact, as in TopNav: the full variant appends
                            "to check delivery timelines", which wrapped one
                            word per line in this narrow slot. */}
                        <DeliveryLocation
                          variant="compact"
                          idleLabel={
                            header?.deliveryLocationLabel || "Detect location"
                          }
                        />
                      </div>
                      {/* Icon-only below lg, so it fits beside the truncating location chip. */}
                      <PetThemeSwitch />
                      {/* Phone counterpart of TopNav's chat launcher. */}
                      <ChatLauncher className="shrink-0" />
                    </div>
                    {/*
                      The phone had no search at all before this: TopNav is
                      `hidden md:block`, so the only search field on a small
                      screen was the one inside /products — unreachable from
                      the home page, a product page or anywhere else. Same
                      component as the desktop navbar, so the suggestions and
                      the keyboard behaviour are identical.

                      This is now the ONLY search field on a phone. The home
                      page and /search each used to render one of their own as
                      well, directly beneath this one, which put two identical
                      fields on the screen at once — see the comments left at
                      both of those call sites. Anything added here shows up on
                      every route, so a page wanting "its own" search should
                      style this one rather than add a second.

                      Suspense because MobileSearchBar reads `?q=` so the field
                      shows the current term on /search; useSearchParams has to
                      be suspended. The fallback is the field's own height, so
                      nothing below it shifts while it resolves.
                    */}
                    <div className="flex items-center gap-2.5">
                      <div className="min-w-0 flex-1">
                        <Suspense
                          fallback={<div className="h-11" aria-hidden="true" />}
                        >
                          <MobileSearchBar
                            placeholder={
                              header?.searchPlaceholder ||
                              "Search for food, toys, treats..."
                            }
                          />
                        </Suspense>
                      </div>
                      <MobileCartButton />
                    </div>
                  </div>
                  </ProfileChrome>
                  <main id="main" className="flex-1"><AccountDesignFrame>{children}</AccountDesignFrame></main>
                  {/*
                    Footer carries its own bottom padding to clear the fixed
                    mobile TabBar, since it's the last element before it.
                    One footer for every page, account pages included.
                  */}
                  <NativeFooter><Footer store={store} footer={footer} /></NativeFooter>
                  <ProfileChrome>
                  <TabBar />
                  {/* Floating chat panel, available on every page. */}
                  <ChatWidget />
                  <ChatLauncher floating />
                  </ProfileChrome>
                </ChatProvider>
                </ActivePetProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </SiteContentProvider>
        <ProfileChrome><CookieBanner /></ProfileChrome>
        <ConsentScripts />
        </ConsentProvider>
      </body>
    </html>
  )
}
