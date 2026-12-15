"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, FishSymbol, HandHeart, NotebookText, PawPrint, Stethoscope, type LucideProps } from "lucide-react"
import { useHomepage, useHomepageField, useHomeCopy, useHomeImage } from "@/lib/useSiteContent"
import styles from "./Ecosystem.module.css"

// lucide has no cow or hen, so these two are drawn on its 24px grid and stroke, to sit beside PawPrint and FishSymbol.
// Same drawings as the app's (mobile-ios components/home/Ecosystem.tsx).
const LINE = { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const
const DOT = { fill: "currentColor", stroke: "none" } as const
function Cow(props: LucideProps) {
  return <svg {...LINE} {...props}>
    <path d="M8 8C6 8 5 6.5 5 4.5" />
    <path d="M16 8c2 0 3-1.5 3-3.5" />
    <path d="M7.2 10.4 3.5 9.8c.3 1.6 1.6 2.6 3.9 2.6" />
    <path d="M16.8 10.4l3.7-.6c-.3 1.6-1.6 2.6-3.9 2.6" />
    <path d="M8.5 8h7a1.5 1.5 0 0 1 1.5 1.6L16.4 14H7.6L7 9.6A1.5 1.5 0 0 1 8.5 8Z" />
    <rect x="6.5" y="14" width="11" height="6.5" rx="3.25" />
    <circle cx="10" cy="11" r="0.8" {...DOT} />
    <circle cx="14" cy="11" r="0.8" {...DOT} />
    <circle cx="10" cy="17.2" r="0.9" {...DOT} />
    <circle cx="14" cy="17.2" r="0.9" {...DOT} />
  </svg>
}
function Hen(props: LucideProps) {
  return <svg {...LINE} {...props}>
    <path d="M6.5 4.6c0-1 1-1.5 1.5-.8.3-1 1.5-1 1.6 0 .8-.4 1.6.3 1.1 1.2" />
    <circle cx="8" cy="7.2" r="2.4" />
    <path d="M5.7 6.6 3.8 7.6l1.9.6" />
    <path d="M6.6 9.4c-.3 1-.1 1.7.6 1.8" />
    <path d="M10.3 8.4C10.6 10 12 11 14 11c2 0 3.5-1 5-3 .8 2 1 3.5 1 5 0 4-3.3 7-7.5 7S5.2 17 5.7 12.6c.1-.9.3-1.7.6-2.4" />
    <path d="M10 14.5c1.5 1.2 3.5 1.5 6 .5" />
    <path d="M11 20v2M14 20v2" />
    <circle cx="7.8" cy="6.9" r="0.75" {...DOT} />
  </svg>
}

// The four businesses around the Charwaha hub. `at` is the circle's centre in the 790×714 map (the same box the
// connector lines are drawn in), so the lines always meet the circles; `cls` places the circle in Ecosystem.module.css.
// `key` is the label of the Strapi ecosystemVertical whose link the circle opens; `href` is used when Strapi has none.
// KUDLZ has no link: the customer is already here.
const BUSINESSES = [
  { id: "kudlz", name: "KUDLZ", note: "Dog and cat care", Icon: PawPrint, at: [279, 110], cls: styles.kudlz, key: "", href: "" },
  { id: "aquatics", name: "Charwaha Aquatics", note: "Aquarium supplies", Icon: FishSymbol, at: [510, 110], cls: styles.aquatics, key: "Charwaha Aquatics", href: "https://charwaha.com/product-category/aquaculture/" },
  { id: "cattle", name: "Cattle", note: "Cattle care", Icon: Cow, at: [112, 326], cls: styles.cattle, key: "Charwaha Cattle", href: "https://charwaha.com/product-category/cattle/" },
  { id: "poultry", name: "Charwaha Poultry", note: "Feed and flock health", Icon: Hen, at: [677, 326], cls: styles.poultry, key: "Charwaha Poultry", href: "https://charwaha.com/product-category/poultry/" },
] as const
const HUB = [394, 544]
// Knowledge and Vets open their pages; Community has no page yet, so it lights the KUDLZ circle, where the community lives.
const SHARED = [
  { id: "knowledge", label: "Knowledge", Icon: NotebookText, href: "/blog" },
  { id: "vets", label: "Vets", Icon: Stethoscope, href: "/consult-now" },
  { id: "community", label: "Community", Icon: HandHeart, href: "" },
] as const

export default function Ecosystem() {
  const t = useHomeCopy()
  const img = useHomeImage()
  const page = useHomepage()
  const title = useHomepageField("ecosystemTitle", "The Charwaha Ecosystem")
  // A business lights up its own line to Charwaha; Community lights up KUDLZ alone.
  const [active, setActive] = useState<string | null>(null)
  const toggle = (id: string) => setActive(current => (current === id ? null : id))
  const lit = (id: string) => active === id || (active === "community" && id === "kudlz")

  return <div id="charwaha" className={styles.eco}>
    <div className={styles.copy}>
      <Image className={styles.logo} src={img("ecosystem.charwaha-logo", "/images/brand/charwaha-dark.webp")} alt={t("ecosystem.charwaha-logo-alt", "Charwaha, the digital farm land")} width={187} height={58} />
      <span className={styles.badge}>{t("ecosystem.a-part-of-charwaha", "A part of Charwaha")}</span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.body}>{t("ecosystem.body", "Charwaha is the parent company. Each animal has its own business, and KUDLZ is the one for dogs and cats. Knowledge, vets and community are shared by all of them.")}</p>
      <a className={styles.visit} href={page?.ecosystemCtaLink || "https://charwaha.com"} target="_blank" rel="noopener noreferrer">{t("ecosystem.visit-charwaha", "Visit charwaha.com")}<ArrowRight aria-hidden="true" /></a>
    </div>

    <div className={styles.side}>
      <div className={styles.mapBox}>
        <div className={styles.map}>
          <svg className={styles.lines} viewBox="0 0 790 714" preserveAspectRatio="none" aria-hidden="true">
            {BUSINESSES.map(({ id, at }) => <line key={id} className={lit(id) ? styles.lit : undefined} x1={at[0]} y1={at[1]} x2={HUB[0]} y2={HUB[1]} />)}
          </svg>
          <div className={styles.hub}>
            <b>{t("ecosystem.hub-title", "Charwaha")}</b>
            <small>{t("ecosystem.hub-note", "One animal care ecosystem. Every part held to the same standard of care, guided by veterinary knowledge.")}</small>
          </div>
          {BUSINESSES.map(({ id, name, note, Icon, cls, key, href }) => {
            const inside = <>
              <Icon className={styles.nodeIcon} aria-hidden="true" />
              <b>{t(`ecosystem.${id}-name`, name)}</b>
              <small>{t(`ecosystem.${id}-note`, note)}</small>
              {id === "kudlz" && <span className={styles.here}>{t("ecosystem.you-are-here", "You are here")}</span>}
            </>
            const className = `${styles.node} ${cls}${lit(id) ? ` ${styles.on}` : ""}`
            const link = key ? page?.ecosystemVerticals?.find(v => v.label === key)?.href || href : ""
            // The other businesses open their Charwaha page; pointing at one lights its line, as a tap does on KUDLZ.
            return link
              ? <a key={id} className={className} href={link} target="_blank" rel="noopener noreferrer" onMouseEnter={() => setActive(id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(id)} onBlur={() => setActive(null)}>{inside}</a>
              : <button key={id} type="button" className={className} aria-pressed={active === id} onClick={() => toggle(id)}>{inside}</button>
          })}
        </div>
      </div>
      <div className={styles.shared}>
        {SHARED.map(({ id, label, Icon, href }) => href
          ? <Link key={id} href={href}><Icon aria-hidden="true" />{t(`ecosystem.${id}`, label)}</Link>
          : <button key={id} type="button" className={active === id ? styles.on : undefined} aria-pressed={active === id} onClick={() => toggle(id)}><Icon aria-hidden="true" />{t(`ecosystem.${id}`, label)}</button>
        )}
      </div>
      <p className={styles.sharedLabel}>{t("ecosystem.explore-at-kudlz", "Explore at KUDLZ")}</p>
      <p className={styles.hint}>{t("ecosystem.tap-hint", "Tap a business or a shared service to see how they connect.")}</p>
    </div>
  </div>
}

/*
  Previous ecosystem (navy hub with six organic nodes on a dashed ring), replaced by the design above.
  Kept for reference, not rendered. Its styles are still in Home.module.css under "Charwaha ecosystem" (.eco, .eco-*).

  import { Bird, Leaf, Waves } from "lucide-react"
  import { ECO_ART } from "@/lib/referenceHomeArt"

  // `key` is the label Strapi's ecosystemVerticals were saved under; `name` is what the diagram shows.
  // Order is the reading order on phones; placement lives in Home.module.css. `link` is the connector to the hub: x1 y1, control, x2 y2 in the 1500×1000 map.
  const VERTICALS = [
    { key: "KUDLZ", name: "KUDLZ", note: "Dogs and cats", href: "https://charwaha.com/product-category/dog/", pos: "kudlz", Icon: PawPrint, link: "750 238 750 268 750 298" },
    { key: "Knowledge & Vets", name: "Knowledge & Vets", note: "Expert care for healthier animals", href: "https://charwaha.com/blog/", pos: "cattle", Icon: Stethoscope, link: "1022 612 1000 600 972 575" },
    { key: "Charwaha Cattle", name: "Cattle", note: "Healthy cattle, stronger tomorrow", href: "https://charwaha.com/product-category/cattle/", pos: "vets", Icon: Leaf, link: "480 360 540 362 566 404" },
    { key: "Community Welfare", name: "Community Welfare", note: "Together for better lives", href: "https://charwaha.com/our-story/", pos: "welfare", Icon: HandHeart, link: "480 660 540 650 584 628" },
    { key: "Charwaha Aquatics", name: "Aquaculture", note: "Sustainable fish for a healthier future", href: "https://charwaha.com/product-category/aquaculture/", pos: "aqua", Icon: Waves, link: "750 762 750 732 750 702" },
    { key: "Charwaha Poultry", name: "Poultry", note: "Quality poultry for growing needs", href: "https://charwaha.com/product-category/poultry/", pos: "poultry", Icon: Bird, link: "1040 300 970 320 930 396" },
  ]
  const Spark = ({ flip = false }) => <svg className="eco-spark" viewBox="0 0 20 24" aria-hidden="true" style={flip ? { scale: "-1 1" } : undefined}><path d="M13 4 4 1M15 12H3M13 20l-9 3" /></svg>

  export default function Ecosystem() {
    const t = useHomeCopy()
  const img = useHomeImage()
    const page = useHomepage()
    const title = useHomepageField("ecosystemTitle", "The Charwaha Ecosystem")
    const body = useHomepageField("ecosystemBodyParagraph1", "One animal care family, guided by vets. KUDLZ looks after the dogs and cats.")
    // All six always show and always use the links above; Strapi only supplies the note.
    const live = VERTICALS.map(vertical => {
      const custom = page?.ecosystemVerticals?.find(v => v.label === vertical.key || v.label === vertical.name)
      return { ...vertical, note: custom?.detail || vertical.note }
    })
    return <div id="charwaha" className="eco sq">
      <div className="eco-copy"><Image className="eco-logo" src={img("ecosystem.charwaha-logo", "/images/brand/charwaha-dark.webp")} alt={t("ecosystem.charwaha-logo-alt", "Charwaha, the digital farm land")} width={187} height={58} /><span className="badge light">{t("ecosystem.a-part-of-charwaha", "A part of Charwaha")}</span><h3 className="h-md">{title}</h3><p>{body}</p><a className="link" href={page?.ecosystemCtaLink || "https://charwaha.com"} target="_blank" rel="noopener noreferrer">Visit charwaha.com<ArrowRight className="ico" /></a></div>
      <div className="eco-map">
        <svg className="eco-links" viewBox="0 0 1500 1000" preserveAspectRatio="none" aria-hidden="true">
          <ellipse className="eco-guide" cx="750" cy="500" rx="610" ry="420" />
          {live.map(({ pos, link }) => {
            const [x1, y1, cx, cy, x2, y2] = link.split(" ")
            return <g key={pos}><path d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} /><circle cx={x1} cy={y1} r="7" /><circle cx={x2} cy={y2} r="7" /></g>
          })}
        </svg>
        <PawPrint className="eco-deco a" aria-hidden="true" /><PawPrint className="eco-deco b" aria-hidden="true" />
        <div className="eco-hub" data-cursor="light"><span className="eco-art eco-mark"><Image src="/images/logo/charwaha-logo.webp" alt="" width={1200} height={281} sizes="80px" /></span><b><Spark />CHARWAHA<Spark flip /></b><small>{t("ecosystem.ecosystem", "Ecosystem")}</small></div>
        {live.map(({ name, note, href, pos, Icon }) => <a key={pos} className={`eco-node ${pos}`} data-cursor={pos === "kudlz" ? "light" : undefined} href={href} target="_blank" rel="noopener noreferrer"><span className="eco-art" dangerouslySetInnerHTML={{ __html: ECO_ART[name] || "" }} /><span className="eco-txt"><b>{name}</b><small>{note}</small></span><Icon className="eco-ico" aria-hidden="true" /></a>)}
      </div>
    </div>
  }
*/
