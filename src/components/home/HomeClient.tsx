"use client"

import { useEffect, useRef, useState } from "react"
import type { Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { useActivePet } from "@/context/ActivePetContext"
import type { HomeGuide, HomeHelpFaq } from "@/lib/homeChaptersTypes"
import ShopByPet from "./ShopByPet"
import WelcomeHero from "./WelcomeHero"
import DayJourney from "./DayJourney"
import ProductShowcase from "./ProductShowcase"
import DayChapters from "./DayChapters"
import HomeOffers from "./HomeOffers"
import DaytimeChapters from "./DaytimeChapters"
import HomeHelp from "./HomeHelp"
import SeoContent from "@/components/seo/SeoContent"
import styles from "./ZipHome.module.css"
import { installDefs } from "@/lib/referenceHomeArt"

/** Drop 3 composition, with the real catalogue and account providers retained. */
export default function HomeClient({ seoContent, guides = [], helpFaqs = [] }: {
  seoContent?: string
  guides?: HomeGuide[]
  helpFaqs?: HomeHelpFaq[]
}) {
  const { petView } = useActivePet()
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
      for (const entry of entries) if (entry.isIntersecting) home.style.setProperty("--page-sky", getComputedStyle(entry.target).getPropertyValue("--chapter-sky").trim() || "#fff")
    }, { rootMargin: "-50% 0px -50% 0px" })
    chapters.forEach(section => observer.observe(section))
    home.dataset.sky = ""
    return () => { observer.disconnect(); delete home.dataset.sky; home.style.removeProperty("--page-sky") }
    // Re-scan once products arrive: the shop and chapter rails only mount then.
  }, [products.length > 0])
  useEffect(() => {
    let live = true
    void loadCatalogue().then(result => { if (live) setProducts(result) }).catch(error => console.log("Error loading home data:", error))
    return () => { live = false }
  }, [])
  return <div ref={ref} className={styles.referenceHome}>
    <DayJourney />
    <WelcomeHero />
    <ShopByPet />
    <div className="wrap"><ProductShowcase products={products} pet={petView} /></div>
    <HomeOffers />
    <DaytimeChapters products={products} guides={guides} />
    <DayChapters products={products} />
    <HomeHelp faqs={helpFaqs} />
    <SeoContent content={seoContent} />
  </div>
}
