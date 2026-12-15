"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Gift, Heart, Moon, Sparkles, Wallet } from "lucide-react"
import { useActivePet } from "@/context/ActivePetContext"
import { useSeason } from "@/components/seasonal/SeasonContext"
import { useSiteContent } from "@/components/SiteContentProvider"
// import { useChat } from "@/context/ChatContext" // chatbot hidden for now
import { useHomepageField, useHomeCopy, useHomeImage } from "@/lib/useSiteContent"
import { getPetTypes } from "@/lib/productFacets"
import { registerForKarma, type Product } from "@/lib/api"
import { KARMA_ROLES, validateKarma } from "@/lib/karma"
import { gmailComposeUrl } from "@/lib/emailLinks"
import ProductCard from "@/components/ProductCard"
import QuickViewModal from "@/components/products/QuickViewModal"
import ReferenceRail from "./ReferenceRail"
import Ecosystem from "./Ecosystem"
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
  "fields": "karma-fields",
  "privacy": "zip-privacy",
  "error": "err",
  "email": "link",
  "programs": "programs",
  "sleepy": "program sq sleepy",
  "marigolds": "zip-marigolds"
}

function KarmaForm() {
  const t = useHomeCopy()
  const { store } = useSiteContent()
  const [role, setRole] = useState<(typeof KARMA_ROLES)[number]>(KARMA_ROLES[0])
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [city, setCity] = useState("")
  const [error, setError] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const sending = useRef(false)
  const status = useRef<HTMLDivElement>(null)
  const support = store?.contactEmail || "support@kudlz.pet"
  const compose = gmailComposeUrl(support, "KUDLZ Karma application") + `&body=${encodeURIComponent(`I'd like to join KUDLZ Karma.\n\nName: ${name.trim()}\nPhone: ${phone.trim()}\nHow I help: ${role}\nCity: ${city.trim()}\nEmail: ${email.trim()}`)}`

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending.current) return
    const application = validateKarma({ name, phone, role, email, city })
    if (typeof application === "string") { setError(application); return }
    sending.current = true
    setError("")
    setState("sending")
    try {
      const data = await registerForKarma(application)
      if (data.registered !== true) throw new Error("We couldn't save your registration. Please try again.")
      setState("done")
      requestAnimationFrame(() => status.current?.focus())
    } catch (failure) {
      // Only the backend's own replies (they carry a status) are shown as-is; a network error or timeout gets the generic line.
      const code = (failure as { status?: number }).status
      setError(failure instanceof Error && code && code < 500 ? failure.message : "We couldn't save your registration. Try again or email your application below.")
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
          <h3>{t("evening.we-are-going-live-on-december-2026", "We are going live on December 1, 2026! Register if you are interested in participating in our pilot program.")}</h3>
          <p className={styles.karmaLine}>{t("evening.every-bowl-makes-a-difference", "Every bowl makes a difference.")}</p>
        </div>
      ) : (
        <form onSubmit={submit} aria-busy={state === "sending"}>
          <h3>{t("evening.join-karma", "Join Karma")}</h3>
          <p>{t("evening.tell-us-how-you-help-join", "Tell us how you help. Join the pilot interest list.")}</p>
          <fieldset disabled={state === "sending"}>
            <legend className="sr-only">{t("evening.how-you-help", "How you help")}</legend>
            <div className={styles.roles}>
              {KARMA_ROLES.map((value) => <button type="button" key={value} aria-pressed={role === value} onClick={() => setRole(value)}>{value === KARMA_ROLES[0] ? t("evening.karma-role-feed", value) : value === KARMA_ROLES[1] ? t("evening.karma-role-foster", value) : t("evening.karma-role-both", value)}</button>)}
            </div>
            <div className={styles.fields}>
              <div>
                <label htmlFor="karma-name">{t("evening.full-name", "Full name")}</label>
                <input id="karma-name" name="name" autoComplete="name" placeholder={t("evening.your-name", "Your name")} value={name} onChange={(e) => { setName(e.target.value); setError("") }} required maxLength={120} />
              </div>
              <div>
                <label htmlFor="karma-phone">{t("evening.phone-number", "Phone number")}</label>
                <input id="karma-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder={t("evening.phone-placeholder", "98765 43210")} value={phone} onChange={(e) => { setPhone(e.target.value); setError("") }} required maxLength={20} />
              </div>
              <div>
                <label htmlFor="karma-city">{t("evening.city", "City")}</label>
                <input id="karma-city" name="city" autoComplete="address-level2" placeholder={t("evening.bengaluru", "Bengaluru")} value={city} onChange={(e) => { setCity(e.target.value); setError("") }} required maxLength={100} />
              </div>
              <div>
                <label htmlFor="karma-email">{t("evening.email", "Email")}</label>
                <input id="karma-email" name="email" type="email" autoComplete="email" placeholder={t("evening.email-placeholder", "you@example.com")} value={email} onChange={(e) => { setEmail(e.target.value); setError("") }} required maxLength={254} aria-describedby={error ? "karma-error" : "karma-privacy"} />
              </div>
            </div>
            <p id="karma-error" className={styles.error} role="alert">{error}</p>
            <button type="submit" className={styles.primary}>{state === "sending" ? t("evening.sending", "Sending…") : t("evening.count-me-in", "Count me in")}<ArrowRight size={18} aria-hidden="true" /></button>
          </fieldset>
          <p id="karma-privacy" className={styles.privacy}>{t("evening.by-joining-you-agree-to-be", "By joining, you agree to be contacted about Karma.")} <Link prefetch={false} href="/privacy-policy">{t("evening.privacy-policy", "Privacy policy")}</Link></p>
          {error && <a href={compose} target="_blank" rel="noopener noreferrer" className={styles.email}>{t("evening.email-my-application", "Email my application")} <ArrowRight size={16} aria-hidden="true" /></a>}
        </form>
      )}
    </div>
  )
}

/* Inline rather than lucide's Snowflake: lucide icons share a chunk with other routes, and this one is homepage-only. */
const Snowflake = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.3 9.6l3.3.9-1 3.2M20.7 14.4l-3.3-.9 1-3.2M3.3 14.4l3.3-.9-1-3.2M20.7 9.6l-3.3.9 1 3.2" />
  </svg>
)

export default function DayChapters({ products }: { products: Product[] }) {
  const t = useHomeCopy()
  const img = useHomeImage()
  const nightStreet = img("evening.night-street", "")
  const duskTitle = useHomepageField("duskTitle", "Tiny outfits. Big festive energy.")
  const { activePet, petView } = useActivePet()
  // const { open: openChat } = useChat() // chatbot hidden for now
  const pet = petView ?? (activePet?.type === "cat" ? "cats" : "dogs")
  const [quickView, setQuickView] = useState<Product | null>(null)
  const [flowers, setFlowers] = useState(0)
  const [burst, setBurst] = useState(false)
  const clearBurst = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (clearBurst.current) clearTimeout(clearBurst.current) }, [])
  /*
   * Christmas campaign (lib/seasonal): the Celebrate stop swaps its Diwali copy, the
   * "Throw marigolds" burst becomes "Make it snow" (drawn by the festive layer), and
   * Christmas outfits lead the picks when the catalogue has any. With the season off
   * every line below falls through to the original Diwali implementation.
   */
  const { christmas, features } = useSeason()
  const xmas = christmas && features.seasonalContent
  const snow = xmas && features.snowfall
  const xmasPicks = xmas ? products.filter((p) => getPetTypes(p).includes(pet) && /christmas|xmas|santa|reindeer|snow|winter|sweater|jumper|hoodie|scarf/i.test(p.title)) : []
  const festive = (xmasPicks.length ? xmasPicks : products.filter((p) => getPetTypes(p).includes(pet) && /kurta|lehenga|sherwani|frock|ethnic|festive/i.test(p.title))).slice(0, 4)
  const treats = products.filter((p) => getPetTypes(p).includes(pet) && /treat|chew|biscuit/i.test([p.title, ...(p.categories ?? []).map((c) => c.name)].join(" "))).slice(0, 4)
  const name = activePet?.name.trim()
  const makeItSnow = () => window.dispatchEvent(new CustomEvent("kz:make-it-snow"))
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
          <span className="mark in"><Sparkles className="ico" aria-hidden="true" /><span className="t">{t("stops.dusk.time", "8:00 pm")}</span><span className="p">{t("evening.celebrate", "Celebrate")}</span></span>
          <div className={styles.festive}>
            <div className={styles.festiveArt}><Image src={img("evening.festive-photo", "/images/photos/festive-pair.webp")} alt={t("evening.festive-photo-alt", "A dog and a cat dressed up with marigold garlands")} fill sizes="(max-width: 760px) 100vw, 45vw" /></div>
            <div className={styles.festiveCopy}>
              <h2 id="dusk-heading" className="h-lg">{xmas ? t("christmas.dusk-title", "Santa Paws is coming to town!") : duskTitle}</h2>
              <p>{xmas ? t("christmas.dusk-copy", "Festive outfits for the photos, plus treats for the four-legged guests.") : t("evening.diwali-kurtas-and-lehengas-plus-treats", "Diwali kurtas and lehengas, plus treats for the four-legged guests.")}</p>
              <div className={styles.actions}>
                <Link prefetch={false} href={`/products?pet=${pet}&cat=fashion`} className={styles.navy}>{t("evening.shop-festive-wear", "Shop festive wear")} <ArrowRight size={18} aria-hidden="true" /></Link>
                {snow
                  ? <button type="button" onClick={makeItSnow} className={styles.white}><Snowflake size={18} />{t("christmas.make-it-snow", "Make it snow")}</button>
                  : <button type="button" onClick={throwFlowers} className={styles.white}><Gift size={18} aria-hidden="true" />{t("evening.throw-marigolds", "Throw marigolds")}</button>}
              </div>
            </div>
            {burst && <div key={flowers} className={styles.marigolds} aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.06}s`, background: i % 2 ? "#ffc34d" : "#e65c00" }} />)}</div>}
          </div>
          {festive.length > 0 && <div className={styles.rail}><div className="row-head"><h3 className="h-md">{t("evening.festive-picks", "Festive picks")}</h3></div><ReferenceRail>{festive.map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>}
          {treats.length > 0 && <div className={styles.rail}><div className={styles.railHeading}><h3 className="h-md">{t("evening.for-the-guests-treats", "For the guests: treats")}</h3><Link prefetch={false} href={`/products?pet=${pet}&q=treats`} className="link">{t("evening.all-treats", "All treats")} <ArrowRight size={18} aria-hidden="true" /></Link></div><ReferenceRail>{treats.map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>}
          <a href="#night" className={styles.next}><span className="ns-l">{t("evening.next-stop", "Next stop")}</span><span className="ns-t">{t("stops.night.time", "10:30 pm")}</span><b>{t("evening.give-back", "Give back")}</b><ArrowRight className="ico" /></a>
        </div>
      </section>

      <section id="night" className={styles.night} aria-labelledby="night-heading">
        <div className={styles.stars} aria-hidden="true">{Array.from({ length: 42 }, (_, i) => <i key={i} style={{ left: `${(i * 61) % 100}%`, top: `${(i * 37) % 90}%`, animationDelay: `${i * 0.13}s` }} />)}</div>
        <div className={styles.nightContent}>
          <span className="mark in"><Moon className="ico" aria-hidden="true" /><span className="t">{t("stops.night.time", "10:30 pm")}</span><span className="p">{t("evening.give-back", "Give back")}</span></span>
          <div className={styles.nightHero}>
            <div><h2 id="night-heading" className="h-xl">{t("evening.lights-out", "Lights out.")}<span>{t("evening.paws-tucked-in", "Paws tucked in.")}</span></h2><p className={styles.lede}>{name ? t("evening.winding-name", "{name}'s day is winding down.").replace("{name}", name) : t("evening.winding", "Time to wind down.")} {t("evening.somewhere", "Somewhere near you, someone is feeding a street dog. KUDLZ Karma is for them.")}</p><p className={styles.karmaLine}>{t("evening.you-look-out-for-them-we", "You look out for them. We've got your back.")}</p></div>
            <div className={styles.nightScene}>
              {/* Sprite layers and registration coordinates are from the supplied reference. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.nightImage} src={nightStreet || "/images/scenes/night-street.webp"} srcSet={nightStreet ? undefined : "/images/scenes/night-street-sm.webp 700w, /images/scenes/night-street.webp 1254w"} sizes="(max-width: 760px) 100vw, 45vw" width={1254} height={1254} alt={t("evening.night-street-alt", "A quiet street at night, where a dog eats from a bowl left beneath a street lamp")} loading="lazy" />
              {/* eslint-disable @next/next/no-img-element */}
              <img className={styles.bowl} src={img("night.dog-bowl-back", "/images/scenes/night-dog/bowl-back.webp")} alt="" loading="lazy" />
              <span className={styles.dog} aria-hidden="true"><img className={styles.dogBody} src={img("night.dog-body", "/images/scenes/night-dog/body.webp")} alt="" loading="lazy" /><span className={`${styles.dogPart} ${styles.dogHead}`}><span><img src={img("night.dog-head", "/images/scenes/night-dog/head.webp")} alt="" loading="lazy" /></span></span><span className={`${styles.dogPart} ${styles.dogTail}`}><span><img src={img("night.dog-tail", "/images/scenes/night-dog/tail.webp")} alt="" loading="lazy" /></span></span></span>
              <img className={styles.bowl} src={img("night.dog-bowl-front", "/images/scenes/night-dog/bowl-front.webp")} alt="" loading="lazy" />
              {/* eslint-enable @next/next/no-img-element */}
            </div>
          </div>
          <div id="karma" className={styles.karma}>
            <div className={styles.karmaCopy}><span className={styles.badge}><Heart size={18} aria-hidden="true" /> {t("evening.kudlz-karma", "KUDLZ Karma")}</span><h3>{t("evening.for-people-who-feed-community-dogs", "For people who feed community dogs and foster rescues.")}</h3><p>{t("evening.a-little-support-for-the-people", "A little support for the people who keep showing up. Join our pilot interest list to hear about Karma when it opens.")}</p><ul className={styles.types}>{[["Feeder", "You feed street dogs."], ["Foster", "You foster rescues."], ["Guardian", "You do both."]].map(([title, note]) => <li key={title}><b>{t(`evening.type-${title.toLowerCase()}-title`, title)}</b><small>{t(`evening.type-${title.toLowerCase()}-note`, note)}</small></li>)}</ul><p className={styles.karmaLine}>{xmas && `${t("christmas.karma-line", "Christmas is for every paw.")} `}{t("evening.every-bowl-makes-a-difference", "Every bowl makes a difference.")}</p></div>
            <KarmaForm />
          </div>
          <div className={styles.programs}>
            <article className="program sq"><Heart aria-hidden="true" /><h3>{t("evening.kudlz-care", "KUDLZ Care")}</h3><p>{t("evening.feeding-wellness-and-everyday-care-with", "Feeding, wellness and everyday care, with guides for every stage of their life.")}</p><Link prefetch={false} href="/kudlz-care" className={styles.white}>{t("evening.explore-care", "Explore care")} <ArrowRight size={18} aria-hidden="true" /></Link></article>
            <article className="program sq"><Wallet aria-hidden="true" /><h3>{t("evening.rewards-wallet", "Rewards & Wallet")}</h3><p>{t("evening.your-orders-wallet-and-pet-s", "Your orders, wallet and pet's routine, together in one place.")}</p><Link prefetch={false} href="/profile" className={styles.white}>{t("evening.go-to-my-pet", "Go to My Pet")} <ArrowRight size={18} aria-hidden="true" /></Link></article>
            <article className={styles.sleepy}><Image src={pet === "cats" ? img("evening.sleepy-cat", "/images/pets/cat-sit.webp") : img("evening.sleepy-dog", "/images/pets/dog-curled.webp")} width={180} height={150} alt="" /><h3>{t("evening.goodnight", "Goodnight")}{name ? `, ${name}` : ""}.</h3><p>{t("evening.a-little-help-whenever-you-need", "A little help whenever you need it.")}</p>{/* Chatbot hidden for now: <button type="button" className={styles.white} onClick={openChat}>{t("evening.ask-teddy", "Ask Teddy")} <ArrowRight size={18} aria-hidden="true" /></button> */}<Link prefetch={false} href="/support" className={styles.white}>{t("evening.contact-support", "Contact support")} <ArrowRight size={18} aria-hidden="true" /></Link></article>
          </div>
          <Ecosystem />
        </div>
      </section>
      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
    </>
  )
}
