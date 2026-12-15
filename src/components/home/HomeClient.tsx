"use client"

import { useEffect, useRef, useState, type ComponentType } from "react"
import type { Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { useActivePet } from "@/context/ActivePetContext"
import type { HomeGuide, HomeHelpFaq } from "@/lib/homeChaptersTypes"
import ShopByPet from "./ShopByPet"
import WelcomeHero from "./WelcomeHero"
import VisionNotice from "./VisionNotice"
import DayJourney from "./DayJourney"
import ProductShowcase from "./ProductShowcase"
import DayChapters from "./DayChapters"
import HomeOffers from "./HomeOffers"
import DaytimeChapters from "./DaytimeChapters"
import HomeHelp from "./HomeHelp"
import SeoContent from "@/components/seo/SeoContent"
import styles from "./Home.module.css"
import { installDefs } from "@/lib/referenceHomeArt"
import "./HomeVision.css"
import { SeasonProvider, useSeason } from "@/components/seasonal/SeasonContext"
import type { ResolvedSeason } from "@/lib/seasonal"

/*
 * Festive decorations (CHRISTMAS_IMPLEMENTATION_PLAN.md). A separate chunk, requested only
 * from this homepage, after hydration, and only while a season is live; it unmounts with the
 * page, taking every portal, listener and timer with it. A plain import() rather than
 * next/dynamic({ ssr: false }), whose client-only helper would land in a chunk other routes share.
 */
function SeasonalLayer() {
  const { christmas } = useSeason()
  const [Decorations, setDecorations] = useState<ComponentType | null>(null)
  useEffect(() => {
    if (!christmas) return
    let live = true
    import("@/components/seasonal/christmas/ChristmasHome")
      .then((module) => { if (live) setDecorations(() => module.default) })
      .catch((error) => console.log("Festive decorations unavailable:", error))
    return () => { live = false }
  }, [christmas])
  return christmas && Decorations ? <Decorations /> : null
}

/** Drop 3 composition, with the real catalogue and account providers retained. */
export default function HomeClient({ season, ...props }: {
  seoContent?: string
  guides?: HomeGuide[]
  helpFaqs?: HomeHelpFaq[]
  season?: Pick<ResolvedSeason, "season" | "features" | "intensity" | "campaign">
}) {
  if (!season) return <Home {...props} />
  return <SeasonProvider initial={season}><Home {...props} /><SeasonalLayer /></SeasonProvider>
}

function Home({ seoContent, guides = [], helpFaqs = [] }: {
  seoContent?: string
  guides?: HomeGuide[]
  helpFaqs?: HomeHelpFaq[]
}) {
  const { petView, petVision } = useActivePet()
  useEffect(() => {
    document.documentElement.dataset.homeVision = petVision === "cats" ? "cat" : petVision === "dogs" ? "dog" : "parent"
    return () => { delete document.documentElement.dataset.homeVision }
  }, [petVision])
  const [products, setProducts] = useState<Product[]>([])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const home = ref.current
    if (!home) return
    const root = document.documentElement
    const textureBefore = root.style.getPropertyValue("--kz-tex")
    const sprayBefore = root.style.getPropertyValue("--kz-spray")
    const ownsDefs = !document.getElementById("kz-defs")
    installDefs()
    home.style.setProperty("--kz-tex", root.style.getPropertyValue("--kz-tex"))
    home.style.setProperty("--kz-spray", root.style.getPropertyValue("--kz-spray"))
    // The supplied grain and SVG patterns stay local to this homepage.
    if (textureBefore) root.style.setProperty("--kz-tex", textureBefore)
    else root.style.removeProperty("--kz-tex")
    if (sprayBefore) root.style.setProperty("--kz-spray", sprayBefore)
    else root.style.removeProperty("--kz-spray")
    return () => {
      if (ownsDefs) document.getElementById("kz-defs")?.remove()
    }
  }, [])
  // The page, not each section, owns the sky: whichever chapter crosses mid-screen sets it, and CSS fades between them.
  useEffect(() => {
    const home = ref.current
    if (!home) return
    const chapters = [...home.querySelectorAll<HTMLElement>("section[id]")].filter(section => !section.querySelector("section[id]"))
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        home.style.setProperty("--page-sky", getComputedStyle(entry.target).getPropertyValue("--chapter-sky").trim() || "#fff")
        // the navy skies; lets content from a light chapter still on screen switch to white
        home.toggleAttribute("data-sky-dark", ["dusk", "night", "care"].includes(entry.target.id))
      }
    }, { rootMargin: "-50% 0px -50% 0px" })
    chapters.forEach(section => observer.observe(section))
    home.dataset.sky = ""
    return () => { observer.disconnect(); delete home.dataset.sky; home.removeAttribute("data-sky-dark"); home.style.removeProperty("--page-sky") }
    // Re-scan once products arrive: the shop and chapter rails only mount then.
  }, [products.length > 0])
  useEffect(() => {
    let live = true
    void loadCatalogue().then(result => { if (live) setProducts(result) }).catch(error => console.log("Error loading home data:", error))
    return () => { live = false }
  }, [])
  return <div ref={ref} className={styles.referenceHome} data-homepage>
    <DayJourney />
    <WelcomeHero />
    <ShopByPet />
    <div className="wrap"><ProductShowcase products={products} pet={petView} /></div>
    <HomeOffers />
    <DaytimeChapters products={products} guides={guides} />
    <DayChapters products={products} />
    <HomeHelp faqs={helpFaqs} />
    <SeoContent content={seoContent} />
    <VisionNotice />
  </div>
}
