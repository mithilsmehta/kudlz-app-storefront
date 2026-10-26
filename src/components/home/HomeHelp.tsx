"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowRight, MessageCircle, Search } from "lucide-react"
import { useChat } from "@/context/ChatContext"
import { useActivePet } from "@/context/ActivePetContext"
import type { HomeHelpFaq } from "@/lib/homeChaptersTypes"


export default function HomeHelp({ faqs }: { faqs: HomeHelpFaq[] }) {
  const { open } = useChat()
  const { activePet, petView } = useActivePet()
  const [query, setQuery] = useState("")
  const [topic, setTopic] = useState("All")
  const [all, setAll] = useState(false)
  const [openQuestion, setOpenQuestion] = useState(faqs[0]?.question || "")
  const topics = ["All", ...new Set(faqs.map(faq => faq.topic))]
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const filtered = faqs.filter(faq => (topic === "All" || topic === faq.topic) && words.every(word => faq.searchText.includes(word)))
  const shown = all || words.length || topic !== "All" ? filtered : filtered.slice(0, 6)
  const cat = petView ? petView === "cats" : activePet?.type === "cat"

  return <section id="care" className="chapter" aria-labelledby="home-help-heading"><div className="wrap">
    <div className="care-head"><div><span className="mark in"><MessageCircle className="ico" /><span className="t">Help desk</span><span className="p">Questions and answers</span></span><h2 id="home-help-heading" className="h-lg">Got a question? Ask away.</h2><p className="lede">Quick answers on food, delivery and returns. Search, pick a topic, or ask Teddy.</p></div><div className="care-find"><label className="faq-search sq"><Search className="ico" /><span className="sr-only">Search frequently asked questions</span><input type="search" placeholder="Search: delivery, returns, food..." value={query} onChange={event => setQuery(event.target.value)} /></label><div className="chips zip-faq-topics" role="group" aria-label="FAQ topics">{topics.map(value => <button type="button" className="chip" key={value} aria-pressed={topic===value} onClick={() => setTopic(value)}>{value}<span className="n">{value === "All" ? faqs.length : faqs.filter(faq => faq.topic===value).length}</span></button>)}</div></div></div>
    <div className="care-grid"><div><p className="zip-status" role="status">{filtered.length} {filtered.length===1 ? "answer" : "answers"}{query && ` for ${query}`}</p><div className="faq">{shown.map(faq => <details key={`${faq.topic}-${faq.question}`} open={openQuestion === faq.question}><summary className="q" onClick={event => { event.preventDefault(); setOpenQuestion(openQuestion === faq.question ? "" : faq.question) }}><span className="tag">{faq.topic}</span><span className="qt">{faq.question}<i aria-hidden="true">+</i></span></summary><div className="a"><div dangerouslySetInnerHTML={{ __html: faq.answerHtml }} /></div></details>)}</div>{!filtered.length && <div className="faq-empty">No matching answers. Try another search or <Link href="/support">contact our support team</Link>.</div>}{shown.length<filtered.length && <button type="button" className="btn white faq-more" onClick={() => setAll(true)}>Show all {filtered.length} questions</button>}<Link href="/faq" className="link zip-all-faqs">Visit the full help centre<ArrowRight className="ico" /></Link></div>
    <aside className="care-side" aria-label="More help"><div className="care-help sq"><Image className="care-illo" src={`/images/pets/${cat ? "cat" : "dog"}-reading.webp`} alt="" width={180} height={180} /><b>Still stuck?</b><small>Ask Teddy, our helper, or reach the support team for a hand with your order.</small><div className="btns"><button type="button" className="btn navy sm" onClick={open}><MessageCircle className="ico" />Ask Teddy</button><Link href="/support" className="btn white sm">Contact support<ArrowRight className="ico" /></Link></div></div></aside></div>
  </div></section>
}
