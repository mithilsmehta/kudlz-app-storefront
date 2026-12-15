"use client";
import { useEffect, useRef, useState } from "react";
import { FOOTER } from "@/components/profile-design/lib/content";
import { useFooterDetails, usePageCopy, usePageImage } from "@/lib/useSiteContent";
import { byId, inr, short, pimg } from "@/components/profile-design/lib/catalog";
import { mountThread } from "@/components/profile-design/lib/thread";
import { runLoader } from "@/components/profile-design/lib/loader";
import { CHAPTERS, revealHero } from "@/components/profile-design/lib/motion";
import { useSite, PetName } from "@/components/profile-design/lib/store";
import { useConsent } from "@/context/ConsentContext";
import { Icon, ShimmerBits, ShimmerHi } from "./ui";
import { ShopLink } from "./Header";

export function Footer() {
  const { me } = useSite();
  // every part of the footer from Strapi (Store, Footer, Page Text "Header & footer"); FOOTER fills whatever Strapi leaves empty
  const { tagline, contact, socials, cols, legal, fineStart, fineEnd, whatsappLabel } = useFooterDetails(FOOTER);
  const img = usePageImage("site");
  return (
    <footer className="site" id="footer">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand"><img src={img("site.logo-white", "/images/logo/kudlz-logo-white.svg")} alt="KUDLZ" width={1303} height={378} /><p>{tagline}</p>
            <ul className="contact">
              <li><a href={`mailto:${contact.email}?subject=${encodeURIComponent("Help with my KUDLZ order")}&body=${encodeURIComponent("Hi KUDLZ team,\n\nMy order number (if any): \nHow can you help: \n\nThanks!")}`}><Icon name="mail" />{contact.email}</a></li>
              <li><a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}><Icon name="phone" />{contact.phone}</a></li>
              <li><a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi KUDLZ, I need help with ")}`} target="_blank" rel="noopener"><Icon name="chat" />{whatsappLabel} {contact.whatsapp}</a></li>
            </ul>
            <div className="socials">{socials.map((s) => <a key={s.label} href={s.href} aria-label={s.label} target="_blank" rel="noopener" data-magnetic><Icon name={s.icon} /></a>)}</div></div>
          {cols.map((c) => <div key={c.title}><h6>{c.title}</h6><ul>{c.links.map(([l, h]) => <li key={l}>{
            h === "#shop" ? <ShopLink pet={l === "Cats" ? "cat" : l === "Dogs" ? "dog" : me.species}>{l}</ShopLink>
            : <a href={h} {...(h.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{l}</a>}</li>)}</ul></div>)}
        </div>
        
        <div className="foot-bottom">
          <nav aria-label="Policies">{legal.map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
          <p className="foot-fine"><span>{fineStart}</span><span>{fineEnd}</span></p>
        </div>
      </div>
    </footer>
  );
}

export function WishDrawer() {
  const { me, wish, toggleWish, add, wishOpen, setWishOpen, openShop } = useSite();
  const close = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (wishOpen) { back.current = document.activeElement as HTMLElement; setTimeout(() => close.current?.focus(), 50); }
    else back.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && wishOpen) setWishOpen(false); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [wishOpen, setWishOpen]);
  const items = wish.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className={"drawer" + (wishOpen ? " open" : "")} aria-hidden={!wishOpen}>
      <div className="scrim" onClick={() => setWishOpen(false)} />
      <aside role="dialog" aria-modal="true" aria-label="Saved items">
        <div className="drawer-head"><h3>Saved</h3><button className="icon-btn" ref={close} aria-label="Close saved items" onClick={() => setWishOpen(false)}><Icon name="x" /></button></div>
        <div id="wish-body">
          {items.length ? (
            <div className="items">{items.map((p) => (
              <div className="order-row" key={p.id}><a className="row-link" href={`/product/${p.id}`} onClick={() => setWishOpen(false)}><img src={pimg(p.img, 128)} alt="" loading="lazy" /><div><b>{short(p)}</b><small>{inr(p.p)}</small></div></a>
                <span className="wish-acts">
                  <button className="btn buy shim sm" onClick={(e) => add(p.id, e.currentTarget)}><ShimmerBits />Add<ShimmerHi /></button>
                  <button className="icon-btn" aria-pressed="true" aria-label={`Remove ${p.t} from saved`} onClick={() => toggleWish(p.id)}><Icon name="heart" /></button>
                </span>
              </div>
            ))}</div>
          ) : (
            <>
              <div className="bag-empty"><img src={me.species === "cat" ? "/profile-design/pets/cat-sit.webp" : "/profile-design/pets/dog-sit.webp"} alt="" loading="lazy" /><p>No favorites yet. Tap a heart and save the good stuff for later.</p></div>
              <button className="btn navy" onClick={() => { setWishOpen(false); openShop({ pet: me.species }); }}>Start shopping</button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

export function CartDrawer() {
  const { me, cart, remove, clearCart, cartOpen, setCartOpen, openShop, pin } = useSite();
  const [step, setStep] = useState<"bag" | "details" | "pay" | "done">("bag");
  const [f, setF] = useState({ name: "", phone: "", addr: "", pin: "560001", pay: "upi" as "upi" | "cod" });
  const [touched, setTouched] = useState(false);
  const [placed, setPlaced] = useState<{ no: string; total: number; pin: string } | null>(null);
  const set = (x: Partial<typeof f>) => setF((o) => ({ ...o, ...x }));
  useEffect(() => setF((o) => ({ ...o, pin })), [pin]);
  const ok = !!f.name.trim() && f.phone.length === 10 && !!f.addr.trim() && f.pin.length === 6;
  useEffect(() => { if (!cartOpen && step === "done") { setStep("bag"); setTouched(false); } }, [cartOpen, step]);
  const close = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (cartOpen) { back.current = document.activeElement as HTMLElement; setTimeout(() => close.current?.focus(), 50); }
    else back.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && cartOpen) setCartOpen(false); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [cartOpen, setCartOpen]);
  const items = Object.entries(cart).map(([id, n]) => ({ p: byId.get(id)!, n })).filter((x) => x.p);
  const total = items.reduce((a, x) => a + x.p.p * x.n, 0);
  const FREE = 699;
  const count = items.reduce((a, x) => a + x.n, 0);
  const place =() => { setPlaced({ no: "KZ" + Math.floor(100000 + Math.random() * 900000), total, pin: f.pin }); clearCart(); setStep("done"); };
  return (
    <div className={"drawer" + (cartOpen ? " open" : "")} aria-hidden={!cartOpen}>
      <div className="scrim" onClick={() => setCartOpen(false)} />
      <aside role="dialog" aria-modal="true" aria-label="Your bag">
        <div className="drawer-head"><h3>Your bag</h3><button className="icon-btn" ref={close} aria-label="Close bag" onClick={() => setCartOpen(false)}><Icon name="x" /></button></div>
        <div id="drawer-body">
          {items.length && step !== "bag" && step !== "done" ? (
            <form className="co" onSubmit={(e) => { e.preventDefault(); if (step === "details") { if (ok) setStep("pay"); else setTouched(true); } else place(); }}>
              <ol className="co-steps"><li className="on">Bag</li><li className={step === "details" || step === "pay" ? "on" : ""}>Details</li><li className={step === "pay" ? "on" : ""}>Pay</li></ol>
              {step === "details" ? (
                <div className="co-fields">
                  <label>Name<input autoComplete="name" value={f.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={touched && !f.name.trim()} /></label>
                  <label>Mobile<input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={f.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "") })} aria-invalid={touched && f.phone.length !== 10} placeholder="10 digits" /></label>
                  <label className="wide">Address<textarea rows={2} autoComplete="street-address" value={f.addr} onChange={(e) => set({ addr: e.target.value })} aria-invalid={touched && !f.addr.trim()} placeholder="House, street, area" /></label>
                  <label>Pincode<input inputMode="numeric" autoComplete="postal-code" maxLength={6} value={f.pin} onChange={(e) => set({ pin: e.target.value.replace(/\D/g, "") })} aria-invalid={touched && f.pin.length !== 6} /></label>
                  {touched && !ok ? <p className="co-err wide" role="alert">Fill in your name, a 10 digit mobile, the address and a 6 digit pincode.</p> : null}
                </div>
              ) : (
                <div className="co-pay">
                  <p className="co-to"><Icon name="pin" /><span><b>{f.name}</b>, {f.addr}, {f.pin}<button type="button" className="link" onClick={() => setStep("details")}>Change</button></span></p>
                  {([["upi", "UPI", "Pay with any UPI app"], ["cod", "Cash on delivery", "Pay when it arrives"]] as const).map(([v, t, s]) => (
                    <label key={v} className={"co-opt" + (f.pay === v ? " on" : "")}><input type="radio" name="pay" checked={f.pay === v} onChange={() => set({ pay: v })} /><span><b>{t}</b><small>{s}</small></span></label>
                  ))}
                </div>
              )}
              <div className="co-sum"><span>{count} {count === 1 ? "item" : "items"}</span><span>{inr(total)}</span></div>
              <p className="tiny">{total >= FREE ? "Free delivery." : `A delivery fee applies under ${inr(FREE)}.`} Arrives in 5 to 7 days.</p>
              <div className="co-btns">
                <button type="button" className="btn white" onClick={() => setStep(step === "pay" ? "details" : "bag")}>Back</button>
                <button type="submit" className="btn buy shim lg"><ShimmerBits />{step === "details" ? "Continue to pay" : `Place order · ${inr(total)}`}<ShimmerHi /></button>
              </div>
            </form>
          ) : items.length ? (
            <>
              <p className="free">{total >= FREE ? <b>Free delivery unlocked.</b> : <>Add <b>{inr(FREE - total)}</b> more for free delivery.</>}</p>
              <div className="free-bar"><i style={{ width: `${Math.min(100, (total / FREE) * 100)}%` }} /></div>
              <div className="items">{items.map((x) => <div className="order-row" key={x.p.id}><img src={pimg(x.p.img, 128)} alt="" loading="lazy" /><div><b>{short(x.p)}</b><small>{inr(x.p.p)} × {x.n}</small></div><button className="icon-btn" aria-label={`Remove ${x.p.t}`} onClick={() => remove(x.p.id)}><Icon name="x" /></button></div>)}</div>
              <div className="total"><span>Total</span><span>{inr(total)}</span></div>
              <button className="btn buy shim lg" onClick={() => setStep("details")}><ShimmerBits />Checkout<ShimmerHi /></button>
            </>
          ) : step === "done" && placed ? (
            <div className="co-done">
              <span className="co-tick"><Icon name="check" /></span>
              <h4>Order placed</h4>
              <p>Order <b>{placed.no}</b>, {inr(placed.total)}. It reaches {placed.pin} in 5 to 7 days, and we&apos;ll WhatsApp you when it ships.</p>
              <p className="tiny">Demo checkout: nothing was charged and no order was sent.</p>
              <button className="btn navy" onClick={() => { setCartOpen(false); setStep("bag"); }}>Back to shopping</button>
            </div>
          ) : (
            <>
              <div className="bag-empty"><img src={me.species === "cat" ? "/profile-design/pets/cat-sit.webp" : "/profile-design/pets/dog-sit.webp"} alt="" loading="lazy" /><p>Your bag is empty. Someone&apos;s waiting for treats.</p></div>
              <button className="btn navy" onClick={() => openShop({ pet: me.species })}>Start shopping</button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

const nowChapter = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 16 ? "lunch" : h >= 16 && h < 19 ? "sunset" : h >= 19 && h < 21 ? "dusk" : "night"; };
export function Thread() {
  const { me } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const now = nowChapter();
    mountThread(ref.current!, me.species, CHAPTERS.filter((c) => c.label).map((c) => ({ id: c.id, label: c.label, ic: c.ic, now: c.id === now }))); }, [me.species]);
  return <div id="thread" ref={ref} role="group" aria-label="Page scroll, chapters of the day" />;
}

export function CookieNote() {
  // Same site-wide ConsentContext record as the main banner, so one choice counts on every page.
  const { isReady, hasConsented, savePreferences } = useConsent();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!isReady || hasConsented) { setShow(false); return; }
    const t = setInterval(() => { if (!document.documentElement.classList.contains("is-loading")) { clearInterval(t); setTimeout(() => setShow(true), 900); } }, 300);
    return () => clearInterval(t);
  }, [isReady, hasConsented]);
  // Exactly what the note promises: on-device storage yes, tracking no.
  const accept = () => { savePreferences({ functional: true, analytics: false, advertising: false }); setShow(false); };
  // the note's words from Strapi (Page Text "Header & footer")
  const t = usePageCopy("site");
  return (
    <div className={"cookie" + (show ? " show" : "")} role="dialog" aria-label="Cookies" aria-hidden={!show}>
      <p><b>{t("site.cookie-title", "Just a few crumbs.")}</b> {t("site.cookie-text", "Your bag and pets stay on this device. No tracking.")} <a className="link" href={t("site.cookie-settings-url", "/cookie-policy")} tabIndex={show ? 0 : -1}>{t("site.cookie-settings", "Settings")}</a></p>
      <div className="cookie-btns"><button className="btn buy shim sm" onClick={accept} tabIndex={show ? 0 : -1}><ShimmerBits />{t("site.cookie-accept", "Accept")}<ShimmerHi /></button></div>
    </div>
  );
}

export function Toast() {
  const { toastMsg } = useSite();
  const [last, setLast] = useState("");
  useEffect(() => { if (toastMsg) setLast(toastMsg); }, [toastMsg]);
  return <div className={"toast" + (toastMsg ? " show" : "")} role="status" aria-live="polite">{toastMsg || last}</div>;
}

export function VisionPill() {
  const { vision, setVision } = useSite();
  if (vision === "parent") return null;
  return <div className="vision-pill"><Icon name="eye" />{vision === "dog" ? "Dog vision: blues and yellows, reds turn muddy." : "Cat vision: soft, cool and muted."}<button onClick={() => setVision("parent")}>Back to Parent</button></div>;
}

export function Loader() {
  const { setReady } = useSite();
  useEffect(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("#hero img")).slice(0, 2);
    const ready = Promise.all([
      document.fonts.ready,
      new Promise((r) => (document.readyState === "complete" ? r(0) : addEventListener("load", r, { once: true }))),
      ...imgs.map((i) => i.decode().catch(() => 0)),
    ]);
    const cap = new Promise((r) => setTimeout(r, 3000));
    document.addEventListener("kz:revealed", () => setReady(true), { once: true });
    runLoader(Promise.race([ready, cap])).then(() => {
      document.documentElement.classList.add("ready");
      revealHero();
    });
  }, [setReady]);
  return (
    <div id="loader" role="status" aria-live="polite" aria-label="Loading KUDLZ">
      <div className="ld-inner">
        <div className="ld-stage" />
        <p className="ld-copy"><span className="ld-txt">fetching your pet&apos;s day</span> · <span className="ld-pct">0%</span></p>
      </div>
    </div>
  );
}
