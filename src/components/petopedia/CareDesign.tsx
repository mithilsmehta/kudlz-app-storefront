"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { ArrowRight, Search } from "lucide-react"
import { useActivePet } from "@/context/ActivePetContext"
import styles from "./CareDesign.module.css"
import WellnessTracker from "./WellnessTracker"
import { usePageCopy, usePageImage } from "@/lib/useSiteContent"

type Guide = { slug: string; title: string; intro: string; topic: string; species: string | undefined; time: string | undefined }
export default function CareDesign({ guides }: { guides: Guide[] }) {
  const t = usePageCopy("kudlz-care")
  const img = usePageImage("kudlz-care")
  const params = useSearchParams()
  const { petView } = useActivePet()
  const [pet, setPet] = useState(params.get("species") === "dog" || params.get("species") === "cat" ? params.get("species")! : "all")
  const topics = [...new Set(guides.map(g => g.topic))]
  const legacy = params.get("category")?.toLowerCase()
  const [topic, setTopic] = useState(params.get("topic") || topics.find(t => legacy && t.toLowerCase().replace(/\W+/g, "-").includes(legacy)) || "all")
  const [query, setQuery] = useState(params.get("q") || "")
  const list = guides.filter(g => (pet === "all" || !g.species || g.species === "both" || g.species === pet) && (topic === "all" || g.topic === topic) && `${g.title} ${g.intro} ${g.topic}`.toLowerCase().includes(query.trim().toLowerCase()))
  const [lead, ...rest] = guides
  const href = (g: Guide) => `/kudlz-care/${g.slug}`
  const meta = (g: Guide) => <small className={styles.tag}>{g.topic}{g.time ? ` · ${g.time}` : ""}</small>
  const heading = (n: string, title: string, intro: string) => <div className={styles.sectionHead}><span>{n}</span><div><h2>{title}</h2><p>{intro}</p></div></div>
  return <div className={styles.page}>
    <header className={styles.hero}>
      <div><nav aria-label="Breadcrumb" className={styles.crumbs}><Link href="/">{t("kudlz-care.home", "Home")}</Link><span>/</span><span>{t("kudlz-care.kudlz-care", "KUDLZ Care")}</span></nav>
        <p className={styles.kicker}>{t("kudlz-care.kudlz-care-pet-care-guides", "KUDLZ Care · Pet care guides")}</p>
        <h1>{t("kudlz-care.little-things-for-a-happier-healthier", "Little things for a happier, healthier pet.")}</h1>
        <p className={styles.intro}>{t("kudlz-care.friendly-practical-guides-to-nutrition-pet", "Friendly, practical guides to nutrition, pet-food shopping and everyday health, made for dog and cat parents in India.")}</p>
        <label className={styles.search}><Search size={20} aria-hidden="true" /><input type="search" aria-label={t("kudlz-care.search-care-guides", "Search care guides")} placeholder={t("kudlz-care.search-care-guides", "Search care guides")} value={query} onChange={e => setQuery(e.target.value)} /></label>
        <div className={styles.chips}>{topics.map(t => <a href="#guides" key={t} onClick={() => setTopic(t)}>{t}<span>{guides.filter(g => g.topic === t).length}</span></a>)}</div>
      </div>
      <div className={styles.art}><img src={petView === "cats" ? img("kudlz-care.img-cat-reading", "/care-design/cat-reading.webp") : img("kudlz-care.img-dog-reading", "/care-design/dog-reading.webp")} width={640} height={600} alt={t("kudlz-care.a-pet-reading-a-care-guide", "A pet reading a care guide")} /></div>
    </header>
    {lead && <section className={styles.section}>
      {heading("01", t("kudlz-care.s1-title", "Guides worth reading first"), t("kudlz-care.s1-intro", "Start here, then dig into the full index below."))}
      <div className={styles.featured}><Link className={styles.lead} href={href(lead)}>{meta(lead)}<h3>{lead.title}</h3><p>{lead.intro}</p><span>{t("kudlz-care.read-guide", "Read guide")} <ArrowRight size={18} /></span></Link>
        <div className={styles.side}>{rest.slice(0, 3).map(g => <Link className={styles.card} href={href(g)} key={g.slug}>{meta(g)}<h3>{g.title}</h3><span>{t("kudlz-care.read", "Read")} <ArrowRight size={16} /></span></Link>)}</div>
      </div>
    </section>}
    <section className={styles.section} id="guides">
      {heading("02", t("kudlz-care.s2-title", "Every guide, one place"), t("kudlz-care.s2-intro", "Pick your pet or a topic to narrow the list."))}
      <div className={styles.filters}><div className={styles.chips}>{[["all", t("kudlz-care.filter-all-pets", "All pets")], ["dog", t("kudlz-care.filter-dogs", "Dogs")], ["cat", t("kudlz-care.filter-cats", "Cats")]].map(([k, l]) => <button key={k} aria-pressed={pet === k} onClick={() => setPet(k)}>{l}</button>)}</div>
        <div className={styles.chips}>{["all", ...topics].map(tp => <button key={tp} aria-pressed={topic === tp} onClick={() => setTopic(tp)}>{tp === "all" ? t("kudlz-care.filter-all-topics", "All topics") : tp}</button>)}</div></div>
      <ol className={styles.index}>{list.map(g => <li key={g.slug}><Link href={href(g)}><span className={styles.number}>{String(guides.indexOf(g) + 1).padStart(2, "0")}</span><span>{meta(g)}<b>{g.title}</b></span><ArrowRight size={20} /></Link></li>)}</ol>
      <p className={styles.result} role="status">{list.length ? t("kudlz-care.count-guides", "{n} guides").replace("{n}", String(list.length)) : t("kudlz-care.no-match", "No guide matches that yet. Try another topic.")}</p>
    </section>
    <section className={styles.section}>
      {heading("03", t("kudlz-care.s3-title", "Dogs and cats need different things"), t("kudlz-care.s3-intro", "The same care areas, met in different ways. Start with your pet."))}
      <div className={styles.pets}>{["dog", "cat"].map(p => <a href="#guides" onClick={() => setPet(p)} key={p}><img src={p === "dog" ? img("kudlz-care.img-dog-head", "/care-design/dog-head.webp") : img("kudlz-care.img-cat-head", "/care-design/cat-head.webp")} width={96} height={96} alt="" loading="lazy" /><div><h3>{p === "dog" ? t("kudlz-care.pet-dog-title", "For dogs") : t("kudlz-care.pet-cat-title", "For cats")}</h3><p>{p === "dog" ? t("kudlz-care.pet-dog-note", "Food by age, breed and size, feeding amounts, ticks and the vaccines that matter.") : t("kudlz-care.pet-cat-note", "Indoor nutrition, water, hairballs and the signs that mean a vet visit.")}</p></div></a>)}</div>
    </section>
    {/* The panel carries its own heading (wellness-title), so no numbered section head here. */}
    <section className={`${styles.section} ${styles.wellness}`} id="wellness" aria-labelledby="wellness-title"><WellnessTracker embedded /></section>
  </div>
}
