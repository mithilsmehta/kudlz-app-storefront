"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { ArrowRight } from "lucide-react"
import { useActivePet } from "@/context/ActivePetContext"
import TrustStrip from "@/components/TrustStrip"
import styles from "./WelcomeHero.module.css"

/** Where each reactive rig draws its pet in its 906×1737 canvas (measured: dog rows 437–1658, cat 461–1714). */
const RIG_FIT = {
  dog: { "--fill": 1221 / 1737, "--floor": 79 / 1221 },
  cat: { "--fill": 1253 / 1737, "--floor": 23 / 1253 },
}

/** The welcome composition from the supplied full-page SVG. */
export default function WelcomeHero() {
  const { activePet, petView, setPetView } = useActivePet()
  const species = petView === "cats" ? "cat" : "dog"
  const [name, setName] = useState("")
  const [savedName, setSavedName] = useState("")
  const [status, setStatus] = useState("")
  const [ready, setReady] = useState(false)
  const rig = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("kudlz_home_pet_name") || ""
      setName(activePet?.name || stored)
      setSavedName(activePet?.name || stored)
    } catch { setName(activePet?.name || "") }
  }, [activePet?.name])
  useEffect(() => {
    setReady(false)
    const loaded = (event: MessageEvent) => {
      if (event.origin === location.origin && event.source === rig.current?.contentWindow && event.data?.kz === `${species}-ready`) setReady(true)
    }
    const move = (event: PointerEvent) => {
      const frame = rig.current
      if (!frame) return
      const rect = frame.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > innerHeight) return
      frame.contentWindow?.postMessage({ kz: species, x: event.clientX - rect.left, y: event.clientY - rect.top }, location.origin)
    }
    window.addEventListener("message", loaded)
    window.addEventListener("pointermove", move, { passive: true })
    // The server-rendered iframe can finish (and post "ready") before hydration attaches the listener; same-origin, so read its flag.
    try { if (rig.current?.contentDocument?.body?.classList.contains("ready")) setReady(true) } catch {}
    return () => { window.removeEventListener("message", loaded); window.removeEventListener("pointermove", move) }
  }, [species])

  // Save is a rare, personal moment: the dog rig has its own hop; the cat rig has none, so nudge its frame.
  const celebrate = () => {
    const frame = rig.current
    if (!ready || !frame || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (species === "dog") frame.contentWindow?.postMessage({ kz: "dog-hop" }, location.origin)
    else frame.animate([{ transform: "none" }, { transform: "translateY(-4%)", offset: .4 }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(0.77, 0, 0.175, 1)" })
  }

  return <section id="welcome" className={styles.hero} aria-labelledby="welcome-title">
    <div className={`wrap ${styles.inner}`}>
      <div className={styles.scene} aria-hidden="true"><Image src={`/images/scenes/${species === "dog" ? "dog-garden" : "cat-room"}.webp`} alt="" fill priority sizes="100vw" /></div>
      <div className={styles.copy}>
        <h1 id="welcome-title">All the good stuff<br /><span key={savedName} className={savedName ? styles.name : undefined}>{savedName || "your best friend"}</span> needs</h1>
        <p>Food, treats and everyday care for dogs and cats, delivered across India.</p>
        <form className={styles.nameChip} onSubmit={event => {
          event.preventDefault()
          const value = name.trim()
          setSavedName(value)
          celebrate()
          try { localStorage.setItem("kudlz_home_pet_name", value); setStatus("Saved on this device") }
          catch { setStatus("Updated for this visit") }
        }}>
          <label htmlFor="home-pet-name">What do we call your bestie?</label>
          <input id="home-pet-name" value={name} onChange={event => { setName(event.target.value); setStatus("") }} maxLength={32} placeholder="e.g. Rocky" autoComplete="off" />
          <div className={styles.species} aria-label="Shop for your pet">
            {(["dog", "cat"] as const).map(pet => <button key={pet} type="button" aria-pressed={species === pet} onClick={() => setPetView(pet === "dog" ? "dogs" : "cats")}><Image src={`/images/pets/${pet}-head.webp`} alt="" width={22} height={22} />{pet === "dog" ? "Dog" : "Cat"}</button>)}
          </div>
          <button className={styles.save} type="submit">Save</button>
        </form>
        <span className="sr-only" role="status">{status}</span>
        <div className={styles.actions}><Link href="#shop" onClick={event => {
          // The showcase renders nothing until products for this pet load; send people to the full shop rather than nowhere.
          if (!document.getElementById("shop")) { event.preventDefault(); location.assign(`/products?pet=${species === "cat" ? "cats" : "dogs"}`) }
        }}>Shop for your pet <ArrowRight size={18} /></Link><Link href="/offers">See today&apos;s offers</Link></div>
      </div>
      <div className={styles.mascot} data-pet={species}>
        <Image src={`/images/pets/${species}-sit.webp`} alt={species === "dog" ? "Teddy, the Kudlz hound" : "The Kudlz tabby cat"} fill priority sizes="(max-width: 700px) 65vw, 35vw" style={{ opacity: ready ? 0 : 1, objectFit: "contain", objectPosition: "bottom" }} />
        <iframe key={species} ref={rig} src={`/images/pets/${species}-reactive.html`} title={`Interactive Kudlz ${species}`} tabIndex={-1} style={{ opacity: ready ? 1 : 0, ...RIG_FIT[species] } as CSSProperties} />
        <span className={styles.hint}>Move your cursor. {species === "dog" ? "He" : "She"} follows.</span>
      </div>
    </div>
    <div className={`wrap ${styles.trust}`}><TrustStrip detailed /></div>
  </section>
}
