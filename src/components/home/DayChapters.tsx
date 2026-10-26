"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Gift, Heart, Moon, Sparkles, Wallet } from "lucide-react"
import { useActivePet } from "@/context/ActivePetContext"
import { useSiteContent } from "@/components/SiteContentProvider"
import { useChat } from "@/context/ChatContext"
import { getPetTypes } from "@/lib/productFacets"
import { type Product } from "@/lib/api"
import { KARMA_ROLES, validateKarma } from "@/lib/karma"
import { gmailComposeUrl } from "@/lib/emailLinks"
import ProductCard from "@/components/ProductCard"
import QuickViewModal from "@/components/products/QuickViewModal"
import ReferenceRail from "./ReferenceRail"
import ZipEcosystem from "./ZipEcosystem"
const styles = {
  "offers": "offers",
  "dusk": "chapter zip-dusk",
  "chapterMark": "mark in",
  "festive": "festive sq",
  "festiveArt": "festive-art photo sq",
  "festiveCopy": "festive-copy",
  "actions": "btns",
  "navy": "btn navy",
  "white": "btn white",
  "primary": "btn buy shim",
  "rail": "rail-block",
  "railHeading": "row-head",
  "next": "next-stop",
  "night": "chapter zip-night",
  "nightContent": "wrap",
  "nightHero": "karma-hero",
  "lede": "lede",
  "karmaLine": "karma-line",
  "stars": "stars",
  "nightScene": "night-scene",
  "nightImage": "night-img",
  "dog": "nd",
  "dogBody": "nd-body",
  "dogPart": "nd-part",
  "dogHead": "nd-head",
  "dogTail": "nd-tail",
  "bowl": "nd-bowl",
  "karma": "karma sq",
  "karmaCopy": "karma-main",
  "badge": "badge",
  "types": "karma-types",
  "form": "karma-form sq",
  "roles": "chips",
  "privacy": "zip-privacy",
  "error": "err",
  "email": "link",
  "programs": "programs",
  "sleepy": "program sq sleepy",
  "marigolds": "zip-marigolds"
}

function KarmaForm() {
  const { store } = useSiteContent()
  const [role, setRole] = useState<(typeof KARMA_ROLES)[number]>(KARMA_ROLES[0])
  const [email, setEmail] = useState("")
  const [city, setCity] = useState("")
  const [error, setError] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const sending = useRef(false)
  const status = useRef<HTMLDivElement>(null)
  const support = store?.contactEmail || "support@kudlz.pet"
  const compose = gmailComposeUrl(support, "KUDLZ Karma application") + `&body=${encodeURIComponent(`I'd like to join KUDLZ Karma.\n\nHow I help: ${role}\nCity: ${city.trim()}\nEmail: ${email.trim()}`)}`

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending.current) return
    const application = validateKarma({ role, email, city })
    if (typeof application === "string") { setError(application); return }
    sending.current = true
    setError("")
    setState("sending")
    try {
      const response = await fetch("/api/karma", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(application),
        signal: AbortSignal.timeout(15_000),
      })
      const data = await response.json()
      if (!response.ok || data.registered !== true) throw new Error(data.error || "We couldn't save your application. Please try again.")
      setState("done")
      requestAnimationFrame(() => status.current?.focus())
    } catch (failure) {
      setError(failure instanceof Error && failure.name !== "TimeoutError" ? failure.message : "We couldn't connect. Try again or email your application below.")
      setState("idle")
    } finally {
      sending.current = false
    }
  }

  return (
    <div className={styles.form}>
      {state === "done" ? (
        <div ref={status} tabIndex={-1} role="status">
          <Heart aria-hidden="true" />
          <h3>You&apos;re on the list.</h3>
          <p>Thank you for what you do. We&apos;ll write to {email.trim()} with updates when the Karma pilot opens.</p>
          <p className={styles.karmaLine}>Every bowl makes a difference.</p>
        </div>
      ) : (
        <form onSubmit={submit} aria-busy={state === "sending"}>
          <h3>Join Karma</h3>
          <p>Tell us how you help. Join the pilot interest list.</p>
          <fieldset disabled={state === "sending"}>
            <legend className="sr-only">How you help</legend>
            <div className={styles.roles}>
              {KARMA_ROLES.map((value) => <button type="button" key={value} aria-pressed={role === value} onClick={() => setRole(value)}>{value}</button>)}
            </div>
            <label htmlFor="karma-city">City</label>
            <input id="karma-city" name="city" autoComplete="address-level2" placeholder="Bengaluru" value={city} onChange={(e) => { setCity(e.target.value); setError("") }} required maxLength={100} />
            <label htmlFor="karma-email">Email</label>
            <input id="karma-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError("") }} required maxLength={254} aria-describedby={error ? "karma-error" : "karma-privacy"} />
            <p id="karma-error" className={styles.error} role="alert">{error}</p>
            <button type="submit" className={styles.primary}>{state === "sending" ? "Sending…" : "Count me in"}<ArrowRight size={18} aria-hidden="true" /></button>
          </fieldset>
          <p id="karma-privacy" className={styles.privacy}>By joining, you agree to be contacted about Karma. <Link href="/privacy-policy">Privacy policy</Link></p>
          {error && <a href={compose} target="_blank" rel="noopener noreferrer" className={styles.email}>Email my application <ArrowRight size={16} aria-hidden="true" /></a>}
        </form>
      )}
    </div>
  )
}

export default function DayChapters({ products }: { products: Product[] }) {
  const { activePet, petView } = useActivePet()
  const { open: openChat } = useChat()
  const pet = petView ?? (activePet?.type === "cat" ? "cats" : "dogs")
  const [quickView, setQuickView] = useState<Product | null>(null)
  const [flowers, setFlowers] = useState(0)
  const [burst, setBurst] = useState(false)
  const clearBurst = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (clearBurst.current) clearTimeout(clearBurst.current) }, [])
  const festive = products.filter((p) => getPetTypes(p).includes(pet) && /kurta|lehenga|sherwani|frock|ethnic|festive/i.test(p.title)).slice(0, 4)
  const treats = products.filter((p) => getPetTypes(p).includes(pet) && /treat|chew|biscuit/i.test([p.title, ...(p.categories ?? []).map((c) => c.name)].join(" "))).slice(0, 4)
  const name = activePet?.name.trim()
  const throwFlowers = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (clearBurst.current) clearTimeout(clearBurst.current)
    setFlowers((n) => n + 1)
    setBurst(true)
    clearBurst.current = setTimeout(() => setBurst(false), 2000)
  }

  return (
    <>
      <section id="dusk" className={styles.dusk} aria-labelledby="dusk-heading">
        <div className="wrap">
          <span className="mark in"><Sparkles className="ico" /><span className="t">8:00 pm</span><span className="p">Celebrate</span><span className="step">Stop 4 of 5</span></span>
          <div className={styles.festive}>
            <div className={styles.festiveArt}><Image src="/images/photos/festive-pair.webp" alt="A dog and a cat dressed up with marigold garlands" fill sizes="(max-width: 760px) 100vw, 45vw" /></div>
            <div className={styles.festiveCopy}>
              <h2 id="dusk-heading" className="h-lg">Tiny outfits. Big festive energy.</h2>
              <p>Diwali kurtas and lehengas, plus treats for the four-legged guests.</p>
              <div className={styles.actions}>
                <Link href={`/products?pet=${pet}&cat=fashion`} className={styles.navy}>Shop festive wear <ArrowRight size={18} aria-hidden="true" /></Link>
                <button type="button" onClick={throwFlowers} className={styles.white}><Gift size={18} aria-hidden="true" />Throw marigolds</button>
              </div>
            </div>
            {burst && <div key={flowers} className={styles.marigolds} aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.06}s`, background: i % 2 ? "#ffc34d" : "#e65c00" }} />)}</div>}
          </div>
          {festive.length > 0 && <div className={styles.rail}><div className="row-head"><h3 className="h-md">Festive picks</h3></div><ReferenceRail>{festive.map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>}
          {treats.length > 0 && <div className={styles.rail}><div className={styles.railHeading}><h3 className="h-md">For the guests: treats</h3><Link href={`/products?pet=${pet}&q=treats`} className="link">All treats <ArrowRight size={18} aria-hidden="true" /></Link></div><ReferenceRail>{treats.map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>}
          <a href="#night" className={styles.next}><span className="ns-l">Next stop</span><span className="ns-t">10:30 pm</span><b>Give back</b><ArrowRight className="ico" /></a>
        </div>
      </section>

      <section id="night" className={styles.night} aria-labelledby="night-heading">
        <div className={styles.stars} aria-hidden="true">{Array.from({ length: 42 }, (_, i) => <i key={i} style={{ left: `${(i * 61) % 100}%`, top: `${(i * 37) % 90}%`, animationDelay: `${i * 0.13}s` }} />)}</div>
        <div className={styles.nightContent}>
          <span className="mark in"><Moon className="ico" /><span className="t">10:30 pm</span><span className="p">Give back</span><span className="step">Stop 5 of 5</span></span>
          <div className={styles.nightHero}>
            <div><h2 id="night-heading" className="h-xl">Lights out.<span>Paws tucked in.</span></h2><p className={styles.lede}>{name ? `${name}'s day is winding down.` : "Time to wind down."} Somewhere near you, someone is feeding a street dog. KUDLZ Karma is for them.</p><p className={styles.karmaLine}>You look out for them. We&apos;ve got your back.</p></div>
            <div className={styles.nightScene}>
              {/* Sprite layers and registration coordinates are from the supplied reference. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.nightImage} src="/images/scenes/night-street.webp" srcSet="/images/scenes/night-street-sm.webp 700w, /images/scenes/night-street.webp 1254w" sizes="(max-width: 760px) 100vw, 45vw" width={1254} height={1254} alt="A quiet street at night, where a dog eats from a bowl left beneath a street lamp" loading="lazy" />
              {/* eslint-disable @next/next/no-img-element */}
              <img className={styles.bowl} src="/images/scenes/night-dog/bowl-back.webp" alt="" loading="lazy" />
              <span className={styles.dog} aria-hidden="true"><img className={styles.dogBody} src="/images/scenes/night-dog/body.webp" alt="" loading="lazy" /><span className={`${styles.dogPart} ${styles.dogHead}`}><span><img src="/images/scenes/night-dog/head.webp" alt="" loading="lazy" /></span></span><span className={`${styles.dogPart} ${styles.dogTail}`}><span><img src="/images/scenes/night-dog/tail.webp" alt="" loading="lazy" /></span></span></span>
              <img className={styles.bowl} src="/images/scenes/night-dog/bowl-front.webp" alt="" loading="lazy" />
              {/* eslint-enable @next/next/no-img-element */}
            </div>
          </div>
          <div id="karma" className={styles.karma}>
            <div className={styles.karmaCopy}><span className={styles.badge}><Heart size={18} aria-hidden="true" /> KUDLZ Karma</span><h3>For people who feed community dogs and foster rescues.</h3><p>A little support for the people who keep showing up. Join our pilot interest list to hear about Karma when it opens.</p><ul className={styles.types}>{[["Feeder", "You feed street dogs."], ["Foster", "You foster rescues."], ["Guardian", "You do both."]].map(([title, note]) => <li key={title}><b>{title}</b><small>{note}</small></li>)}</ul><p className={styles.karmaLine}>Every bowl makes a difference.</p></div>
            <KarmaForm />
          </div>
          <div className={styles.programs}>
            <article className="program sq"><Heart aria-hidden="true" /><h3>Kudlz &amp; Care</h3><p>Feeding, wellness and everyday care, with guides for every stage of their life.</p><Link href="/kudlz-care" className={styles.white}>Explore care <ArrowRight size={18} aria-hidden="true" /></Link></article>
            <article className="program sq"><Wallet aria-hidden="true" /><h3>Rewards &amp; Wallet</h3><p>Your orders, wallet and pet&apos;s routine, together in one place.</p><Link href="/profile" className={styles.white}>Go to My Pet <ArrowRight size={18} aria-hidden="true" /></Link></article>
            <article className={styles.sleepy}><Image src={pet === "cats" ? "/images/pets/cat-sit.webp" : "/images/pets/dog-curled.webp"} width={180} height={150} alt="" /><h3>Goodnight{name ? `, ${name}` : ""}.</h3><p>A little help whenever you need it.</p><button type="button" className={styles.white} onClick={openChat}>Ask Teddy <ArrowRight size={18} aria-hidden="true" /></button></article>
          </div>
          <ZipEcosystem />
        </div>
      </section>
      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
    </>
  )
}
