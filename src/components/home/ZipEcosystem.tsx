"use client"

import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { ECO_ART } from "@/lib/referenceHomeArt"
import { useHomepage, useHomepageField } from "@/lib/useSiteContent"

const VERTICALS = [
  { name: "KUDLZ", note: "Dogs and cats", href: "https://charwaha.com/product-category/dog/", position: "main" },
  { name: "Charwaha Aquatics", note: "Fish and aquariums", href: "https://charwaha.com/product-category/aquaculture/", position: "t1" },
  { name: "Charwaha Poultry", note: "Poultry farmers", href: "https://charwaha.com/product-category/poultry/", position: "t2" },
  { name: "Charwaha Cattle", note: "Dairy farmers", href: "https://charwaha.com/product-category/cattle/", position: "t3" },
  { name: "Community Welfare", note: "Strays and shelters", href: "https://charwaha.com/our-story/", position: "t4" },
  { name: "Knowledge & Vets", note: "Vet advice for all of it", href: "https://charwaha.com/blog/", position: "dew" },
]
export default function ZipEcosystem() {
  const page = useHomepage()
  const title = useHomepageField("ecosystemTitle", "The Charwaha Ecosystem")
  const body = useHomepageField("ecosystemBodyParagraph1", "One animal care family, guided by vets. KUDLZ looks after the dogs and cats.")
  return <div id="charwaha" className="eco sq"><div className="eco-copy"><Image className="eco-logo" src="/images/brand/charwaha-dark.png" alt="Charwaha, the digital farm land" width={187} height={58} /><span className="badge light">A part of Charwaha</span><h3 className="h-md">{title}</h3><p>{body}</p><a className="link" href={page?.ecosystemCtaLink || "https://charwaha.com"} target="_blank" rel="noopener noreferrer">Visit charwaha.com<ArrowRight className="ico" /></a></div><div className="paw in">{VERTICALS.map(({ name, note, href, position }) => {
    const custom = page?.ecosystemVerticals?.find(vertical => vertical.label === name)
    if (custom && !custom.isLive) return null
    return <a key={name} className={`paw-pad ${position}${position === "main" ? " you" : ""}`} href={custom?.href || href} target="_blank" rel="noopener noreferrer"><span className="eco-art" dangerouslySetInnerHTML={{ __html: ECO_ART[name] || "" }} /><b>{name}</b><small>{custom?.detail || note}</small></a>
  })}</div></div>
}
