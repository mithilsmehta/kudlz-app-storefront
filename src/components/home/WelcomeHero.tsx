"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PetKey } from "@/lib/content";
import { useActivePet } from "@/context/ActivePetContext";
import { setFrameAnimationActive } from "@/lib/frameAnimation";
import styles from "./WelcomeHero.module.css";
import { useHomepage, useHomepageField, useHomeCopy, useHomeImage } from "@/lib/useSiteContent";

// The four promises under the hero. Text comes from Strapi's Home Page → Hero Features, card by card in this order;
// the icons stay with the design, and the text here fills any card Strapi leaves empty.
const TRUST = [
  ["verified", "Curated & trusted products", "Every pack sealed and genuine"],
  ["truck", "Delivered with care", "Free over ₹699, 5-6 days"],
  ["returns", "Easy returns", "Exchange or Kudlz Wallet credit"],
  ["lock", "Secure payments", "UPI, cards and wallets"],
];

import { Icon, Seg, ShimmerBits, ShimmerHi, words } from "@/components/ui";



export default function WelcomeHero() {
  const t = useHomeCopy()
  const img = useHomeImage()
  // `t` is reused below for timestamps inside effects and handlers, so those read the Strapi text as `copy`
  const copy = t
  // the words that cycle after "your" in the headline
  const flips = (pet: PetKey) => (pet === "cat"
    ? [t("welcome.flip-cat-1", "best friend"), t("welcome.flip-cat-2", "little queen"), t("welcome.flip-cat-3", "fur baby")]
    : [t("welcome.flip-dog-1", "best friend"), t("welcome.flip-dog-2", "good boy"), t("welcome.flip-dog-3", "fur baby")])
  const your = t("welcome.flip-your", "your")
  const heroFeatures = useHomepage()?.heroFeatures
  // Text and pictures editable in Strapi (Home Page); the built-in values are the fallback.
  const titleLead = useHomepageField("welcomeTitleLead", "All the good stuff");
  const titleTrail = useHomepageField("welcomeTitleTrail", "needs");
  const subtitle = useHomepageField("welcomeSubtitle", "Food, treats and everyday care for dogs and cats, delivered across India.");
  const namePrompt = useHomepageField("welcomeNamePrompt", "What do we call your bestie?");
  const primaryCta = useHomepageField("welcomePrimaryCtaLabel", "Shop for your pet");
  const secondaryCta = useHomepageField("welcomeSecondaryCtaLabel", "See today's offers");
  const sceneDog = useHomepageField("welcomeSceneDogImageUrl", "");
  const sceneCat = useHomepageField("welcomeSceneCatImageUrl", "");
  const { activePet, pets, petView, setPetSpecies, setActivePetId } = useActivePet();
  const [savedName, setSavedName] = useState("");
  const [status, toast] = useState("");
  const [fine, setFine] = useState(false);
  const [reduce, setReduce] = useState(true);
  const [ready, setReady] = useState(false);
  const me = { species: (petView === "cats" ? "cat" : "dog") as PetKey, name: savedName, set: !!savedName };
  useEffect(() => {
    const pointer = matchMedia("(hover: hover) and (pointer: fine)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setFine(pointer.matches); setReduce(motion.matches); };
    sync(); setReady(true);
    pointer.addEventListener("change", sync); motion.addEventListener("change", sync);
    return () => { pointer.removeEventListener("change", sync); motion.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    let stored = "";
    try { stored = localStorage.getItem("kudlz_home_pet_name") || ""; } catch {}
    // The name belongs to the species shown: a dog gets the dog's name, a cat the cat's. The active pet leads when
    // it matches; with pets saved but none of this species the name is left blank, and with no pets it is the typed one.
    const kind = petView === "cats" ? "cat" : "dog";
    const pet = activePet?.type === kind ? activePet : pets.find((p) => p.type === kind);
    setSavedName(pet?.name || (pets.length ? "" : stored));
  }, [activePet, pets, petView]);
  // The hero is shown for the saved pet, so it follows that pet's species when it loads or changes: a
  // leftover Cat pick must not sit beside a dog's name. The Dog / Cat switch still overrides it afterwards.
  useEffect(() => {
    if (activePet?.type === "dog" || activePet?.type === "cat") setPetSpecies(activePet.type === "cat" ? "cats" : "dogs");
  }, [activePet?.id, activePet?.type, setPetSpecies]);
  // Signed-in shoppers pick the name from their saved pets of the species on show; "Someone else" types one.
  const [typing, setTyping] = useState(false);
  useEffect(() => setTyping(false), [petView]);
  const [pickOpen, setPickOpen] = useState(false);
  const pickRef = useRef<HTMLDivElement>(null);
  useEffect(() => setPickOpen(false), [petView]);
  useEffect(() => {
    if (!pickOpen) return;
    const away = (e: PointerEvent) => { if (!pickRef.current?.contains(e.target as Node)) setPickOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPickOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [pickOpen]);
  const setMe = (value: { species?: PetKey; name?: string; set?: boolean }) => {
    // Species only: the "See it like a" theme stays as chosen (Parent keeps true colour).
    if (value.species) setPetSpecies(value.species === "cat" ? "cats" : "dogs");
    if (value.name !== undefined) {
      setSavedName(value.name);
      try { localStorage.setItem("kudlz_home_pet_name", value.name); } catch {}
    }
  };
  const named = me.set && me.name.trim();
  const speciesPets = pets.filter((p) => p.type === (me.species === "cat" ? "cat" : "dog"));
  const [name, setName] = useState(me.name);
  const [flip, setFlip] = useState({ text: your + " " + flips(me.species)[0], k: 0 });
  const pet = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLElement>(null);
  const she = me.species === "cat";
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = card.current, s = stage.current; if (!c || !s) return;
    const set = () => { const cr = c.getBoundingClientRect(), sr = s.getBoundingClientRect();
      c.style.setProperty("--sx", sr.left - cr.left + sr.width / 2 + "px"); c.style.setProperty("--sb", sr.bottom - cr.top + "px"); c.style.setProperty("--sh", sr.height + "px"); };
    set(); const ro = new ResizeObserver(set); ro.observe(c); ro.observe(s); return () => ro.disconnect();
  }, []);
  const ball = useRef<HTMLSpanElement>(null);
  const ballShadow = useRef<HTMLSpanElement>(null);
  const lastPtr = useRef(-1e9);
  const lastGreet = useRef(0);
  const cheerT = useRef(0);
  const hovering = useRef(false);
  const cheerRef = useRef(false);
  const rigOnRef = useRef(false);
  const crigOnRef = useRef(false);
  const [cheer, setCheer] = useState(false);
  const [hop, setHop] = useState(0);
  const [say, setSay] = useState<{ k: number; t: string } | null>(null);
  const [hearts, setHearts] = useState<{ k: number; x: number; s: number; d: number }[]>([]);
  cheerRef.current = cheer;

  useEffect(() => setName(me.name), [me.name]);
  useEffect(() => {
    if (!fine || reduce) return;
    const p = pet.current!;
    let raf = 0;
    let idle = 0;
    const aim = (ex: number, ey: number) => { p.style.setProperty("--ex", ex.toFixed(3)); p.style.setProperty("--ey", ey.toFixed(3)); };
    const move = (e: PointerEvent) => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0;
      const r = p.getBoundingClientRect(), hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.19;
      const dx = (e.clientX - hx) / innerWidth; p.style.setProperty("--lean", (Math.max(-1, Math.min(1, dx * 2)) * 4).toFixed(2) + "deg");
      if (!p.classList.contains("cat")) return; // both pets lean; only the cat's eyes are aimed here (the dog's rig turns his head itself)
      const reach = 0.45 * Math.max(innerWidth, innerHeight);
      let ux = (e.clientX - hx) / reach, uy = (e.clientY - hy) / reach; const l = Math.hypot(ux, uy); if (l > 1) { ux /= l; uy /= l; }
      aim(ux, uy); clearTimeout(idle); idle = window.setTimeout(() => aim(0, 0), 1500); }); };
    const out = () => { p.style.setProperty("--lean", "0deg"); aim(0, 0); };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); clearTimeout(idle); };
  }, [fine, reduce]);
  const rig = useRef<HTMLIFrameElement>(null);
  const [rigOn, setRigOn] = useState(false);
  const crig = useRef<HTMLIFrameElement>(null);
  const [crigOn, setCrigOn] = useState(false);
  const [seen, setSeen] = useState({ dog: false, cat: false });
  const visible = useRef(true);
  const species = useRef(me.species);
  species.current = me.species;
  useEffect(() => setSeen((v) => (v[me.species] ? v : { ...v, [me.species]: true })), [me.species]);
  useEffect(() => {
    const sync = () => {
      for (const [frame, pet] of [[rig.current, "dog"], [crig.current, "cat"]] as const) {
        setFrameAnimationActive(frame, visible.current && !document.hidden && pet === me.species);
      }
    };
    const observer = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; sync(); });
    if (stage.current) observer.observe(stage.current);
    rig.current?.addEventListener("load", sync);
    crig.current?.addEventListener("load", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer.disconnect();
      rig.current?.removeEventListener("load", sync);
      crig.current?.removeEventListener("load", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [me.species, rigOn, crigOn]);
  rigOnRef.current = rigOn;
  crigOnRef.current = crigOn;
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin !== location.origin) return; if (e.source === rig.current?.contentWindow && e.data?.kz === "dog-ready") setRigOn(true); if (e.source === crig.current?.contentWindow && e.data?.kz === "cat-ready") setCrigOn(true); };
    addEventListener("message", onMsg);
    const ready = (f: HTMLIFrameElement | null) => !!f?.contentWindow?.document?.body?.classList.contains("ready");
    const look = window.setInterval(() => { if (ready(rig.current)) setRigOn(true); if (ready(crig.current)) setCrigOn(true); if (ready(rig.current) && ready(crig.current)) clearInterval(look); }, 250);
    const stopLook = window.setTimeout(() => clearInterval(look), 30000);
    if (!fine) return () => { removeEventListener("message", onMsg); clearInterval(look); clearTimeout(stopLook); };
    let raf = 0, lx = 0, ly = 0;
    const send = () => { raf = 0; if (!visible.current || document.hidden) return; for (const [f, kz] of [[rig.current, "dog"], [crig.current, "cat"]] as const) { if (!f?.contentWindow || kz !== species.current) continue; const r = f.getBoundingClientRect(); f.contentWindow.postMessage({ kz, x: lx - r.left, y: ly - r.top }, location.origin); } };
    const move = (e: PointerEvent) => { lx = e.clientX; ly = e.clientY; if (!raf) raf = requestAnimationFrame(send); };
    const leave = () => { rig.current?.contentWindow?.postMessage({ kz: "dog", leave: true }, location.origin); crig.current?.contentWindow?.postMessage({ kz: "cat", leave: true }, location.origin); };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { clearInterval(look); clearTimeout(stopLook); removeEventListener("message", onMsg); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, [fine]);

  const look = useCallback((cx: number, cy: number) => {
    if (me.species === "dog" || crigOnRef.current) { const f = me.species === "dog" ? rig.current : crig.current; if (!f?.contentWindow) return; const r = f.getBoundingClientRect(); f.contentWindow.postMessage({ kz: me.species, x: cx - r.left, y: cy - r.top }, location.origin); return; }
    const p = pet.current; if (!p) return;
    const r = p.getBoundingClientRect(), hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.19, reach = 0.45 * Math.max(innerWidth, innerHeight);
    let ux = (cx - hx) / reach, uy = (cy - hy) / reach; const l = Math.hypot(ux, uy); if (l > 1) { ux /= l; uy /= l; }
    p.style.setProperty("--ex", ux.toFixed(3)); p.style.setProperty("--ey", uy.toFixed(3));
  }, [me.species]);
  const greet = useCallback((long = false) => {
    const t = performance.now();
    if (t - lastGreet.current < 3000) return; // at most one hop every 3s, however often it is triggered
    lastGreet.current = t;
    setCheer(true);
    clearTimeout(cheerT.current);
    cheerT.current = window.setTimeout(() => {
      setCheer(false);
      if (me.species === "dog" && !hovering.current) rig.current?.contentWindow?.postMessage({ kz: "dog", leave: true }, location.origin);
      if (me.species === "cat") crig.current?.contentWindow?.postMessage({ kz: "cat-happy", on: false }, location.origin);
    }, long ? 2800 : 2000);
    if (me.species === "dog") { const f = rig.current; if (f?.contentWindow) { const r = f.getBoundingClientRect(); f.contentWindow.postMessage({ kz: "dog", x: (r.width * 466) / 906, y: (r.height * 520) / 1737 }, location.origin); } }
    if (me.species === "cat") crig.current?.contentWindow?.postMessage({ kz: "cat-happy", on: true }, location.origin);
    if (reduce) return;
    setHop((k) => k + 1);
    if (me.species === "dog" && rigOnRef.current) rig.current?.contentWindow?.postMessage({ kz: "dog-hop" }, location.origin);
    if (me.species === "cat" && crigOnRef.current) crig.current?.contentWindow?.postMessage({ kz: "cat-hop" }, location.origin);
    const w = me.species === "dog" ? [copy("welcome.say-dog-1", "Woof!"), copy("welcome.say-dog-2", "Hi!"), copy("welcome.say-dog-3", "Treats?"), copy("welcome.say-dog-4", "Play?")] : [copy("welcome.say-cat-1", "Meow!"), copy("welcome.say-cat-2", "Mrrp?"), copy("welcome.say-cat-3", "Hello!"), copy("welcome.say-cat-4", "Pet me?")];
    setSay({ k: t, t: w[Math.floor(Math.random() * w.length)] });
    setHearts(Array.from({ length: 5 }, (_, i) => ({ k: t + i, x: (i - 2) * 26 + Math.random() * 12, s: 0.8 + Math.random() * 0.5, d: i * 90 })));
    window.setTimeout(() => { setSay(null); setHearts([]); }, 1900);
  }, [me.species, reduce]);
  useEffect(() => {
    const move = () => { lastPtr.current = performance.now(); };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  useEffect(() => {
    if (reduce || !ready) return;
    let t = 0;
    const next = () => {
      t = window.setTimeout(() => {
        const r = stage.current?.getBoundingClientRect();
        if (r && !document.hidden && r.bottom > 80 && r.top < innerHeight - 80 && performance.now() - lastPtr.current > 3500) greet();
        next();
      }, 6000 + Math.random() * 3000);
    };
    next();
    return () => clearTimeout(t);
  }, [greet, reduce, ready]);
  useEffect(() => {
    if (reduce) return;
    const st = stage.current!, b = ball.current!, sh = ballShadow.current!;
    let raf = 0, vis = true, W = 0, H = 0, lastSend = 0;
    const t0 = performance.now();
    const size = () => { W = st.clientWidth; H = st.clientHeight; };
    size();
    const ro = new ResizeObserver(size); ro.observe(st);
    const R = 17, T = 1.15;
    const frame = (now: number) => {
      raf = 0;
      if (!vis || document.hidden) return;
      const t = (now - t0) / 1000, ph = (t % T) / T;
      const arc = 1 - (2 * ph - 1) ** 2;
      const sq = (1 - arc) ** 8;
      const x = W * 0.5 + Math.sin((t * 2 * Math.PI) / 9) * W * 0.4;
      const y = H - 20 - R - Math.min(H * 0.36, 170) * arc;
      b.style.transform = `translate(${(x - R).toFixed(1)}px, ${(y - R).toFixed(1)}px) rotate(${(t * 240).toFixed(0)}deg) scale(${(1 + 0.16 * sq).toFixed(3)}, ${(1 - 0.16 * sq).toFixed(3)})`;
      sh.style.transform = `translate(${(x - 20).toFixed(1)}px, ${H - 22}px) scale(${(0.45 + 0.55 * (1 - arc)).toFixed(3)}, 1)`;
      sh.style.opacity = (0.25 + 0.5 * (1 - arc)).toFixed(2);
      if (now - lastPtr.current > 2200 && !cheerRef.current && now - lastSend > 40) { lastSend = now; const r = st.getBoundingClientRect(); look(r.left + x, r.top + y); }
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: "60px" });
    io.observe(st);
    const vc = () => { if (!document.hidden && vis && !raf) raf = requestAnimationFrame(frame); };
    document.addEventListener("visibilitychange", vc);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", vc); };
  }, [reduce, look]);

  useEffect(() => {
    if (named) { setFlip({ text: me.name, k: 0 }); return; }
    let i = 0;
    setFlip({ text: your + " " + flips(me.species)[0], k: 0 });
    if (reduce) return;
    const t = setInterval(() => {
      if (document.activeElement?.id === "home-pet-name" || (document.getElementById("home-pet-name") as HTMLInputElement | null)?.value.trim()) return;
      i = (i + 1) % flips(me.species).length;
      setFlip({ text: your + " " + flips(me.species)[i], k: i + 1 });
    }, 2600);
    return () => clearInterval(t);
  }, [me.species, named, me.name, reduce]);

  useEffect(() => {
    if (!fine) return;
    const c = card.current!;
    let gx = 0, gy = 0, raf = 0;
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); gx = e.clientX - r.left; gy = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (glow.current) glow.current.style.transform = `translate3d(${gx}px, ${gy}px, 0)`; c.style.setProperty("--rx", (gx / r.width - 0.5).toFixed(3)); c.style.setProperty("--ry", (gy / r.height - 0.5).toFixed(3)); }); };
    c.addEventListener("pointermove", move, { passive: true });
    return () => c.removeEventListener("pointermove", move);
  }, [fine]);

  const pickPet = (sp: string) => {
    if (sp === me.species) return;
    setMe({ species: sp as PetKey });
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim().replace(/[<>]/g, "");
    setMe({ name: n, set: true });
    toast(n ? `Saved on this device. Shopping for ${n}.` : `Saved. Showing ${me.species} picks first.`);
    greet(true);
  };
  const shown = name.trim() && !named ? name.trim() : flip.text;
  const animate = !reduce && !(name.trim() && !named);
  useLayoutEffect(() => {
    const h1 = head.current!, l2 = h1.querySelector<HTMLElement>(".hl2")!;
    h1.style.removeProperty("--fit");
    const over = l2.scrollWidth / l2.clientWidth;
    if (over > 1) h1.style.setProperty("--fit", (1 / over).toFixed(3));
  }, [shown]);


  return (
    <section id="welcome" className={styles.heroScope} aria-label={t("welcome.welcome-to-kudlz", "Welcome to KUDLZ")}><div className="hero">
      <div className="hero-card sq" ref={card}>
        <div className="hero-room" data-pet={me.species} aria-hidden="true"><span className="room dog"><img src={sceneDog || "/images/scenes/dog-garden.webp"} srcSet={sceneDog ? undefined : "/images/scenes/dog-garden-sm.webp 900w, /images/scenes/dog-garden.webp 1672w"} sizes="(max-width: 900px) 100vw, 60vw" width={1672} height={941} alt="" /></span><span className="room cat"><img src={sceneCat || "/images/scenes/cat-room.webp"} srcSet={sceneCat ? undefined : "/images/scenes/cat-room-sm.webp 900w, /images/scenes/cat-room.webp 1672w"} sizes="(max-width: 900px) 100vw, 60vw" width={1672} height={941} alt="" loading="lazy" /></span></div>
        <div className="hero-dots" aria-hidden="true" /><i className="hero-glow" aria-hidden="true" ref={glow} />
        <div className="hero-copy">
          <h1 className="h-hero" ref={head}>
            <span className="hl">{words(titleLead)}</span>{" "}
            <span className="hl hl2"><span className="flip" aria-live="polite"><span key={shown + flip.k} className={"flip-in" + (animate ? " go" : "")}>{animate ? shown.split(" ").map((w, wi, all) => { const at = all.slice(0, wi).join(" ").length + (wi ? 1 : 0); return <span key={wi}>{wi ? " " : null}<span className="flip-w">{[...w].map((ch, i) => <span key={i} style={{ "--i": at + i } as React.CSSProperties}>{ch}</span>)}</span></span>; }) : shown}</span></span>{" "}
            <span>{words(titleTrail, 1)}</span></span>
          </h1>
          <p className="lede" style={{ "--d": ".5s" } as React.CSSProperties}>{subtitle}</p>
          <div className="hero-actions" style={{ "--d": ".6s" } as React.CSSProperties}>
            <form className="name-chip" onSubmit={save} noValidate>
              <label htmlFor="home-pet-name">{named ? t("welcome.shopping-for", "Shopping for") : namePrompt}</label>
              {speciesPets.length > 0 && !typing ? (
                <div className="pet-pick" ref={pickRef}>
                  <button type="button" id="home-pet-name" className="pet-pick-btn" aria-haspopup="listbox" aria-expanded={pickOpen} aria-label="Choose your pet" onClick={() => setPickOpen((o) => !o)}>
                    <span className={me.name ? "" : "ph"}>{me.name || "Choose your pet"}</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                  {pickOpen && (
                    <ul className="pet-pick-menu" role="listbox" aria-label="Your pets">
                      {speciesPets.map((p) => {
                        const on = p.name === me.name;
                        return (
                          <li key={p.id} role="option" aria-selected={on}>
                            <button type="button" className={on ? "on" : ""} onClick={() => { setActivePetId(p.id); setMe({ name: p.name, set: true }); setPickOpen(false); }}>
                              <span>{p.name}</span>{on && <Icon name="check" className="ico" />}
                            </button>
                          </li>
                        );
                      })}
                      <li role="option" aria-selected="false">
                        <button type="button" className="other" onClick={() => { setTyping(true); setPickOpen(false); setMe({ name: "", set: false }); }}>Someone else…</button>
                      </li>
                    </ul>
                  )}
                </div>
              ) : (
                <span className="pet-type">
                  <input id="home-pet-name" maxLength={18} autoComplete="off" placeholder={t("welcome.name-placeholder", "e.g. Rocky")} value={name} onChange={(e) => setName(e.target.value)} />
                  {speciesPets.length > 0 && (
                    <button type="button" className="pet-pick-back" onClick={() => {
                      // Back to the saved pets: the active pet when it is of this species, else the first one.
                      const back = speciesPets.find((p) => p.id === activePet?.id) ?? speciesPets[0];
                      setTyping(false); setActivePetId(back.id); setMe({ name: back.name, set: true });
                    }}>My pets</button>
                  )}
                </span>
              )}
              <Seg value={me.species} onChange={pickPet} options={[{ v: "dog", label: <><img className="pet-face" src={img("welcome.dog-head", "/images/pets/dog-head.webp")} alt="" />{t("welcome.pet-dog", "Dog")}</> }, { v: "cat", label: <><img className="pet-face" src={img("welcome.cat-head", "/images/pets/cat-head.webp")} alt="" />{t("welcome.pet-cat", "Cat")}</> }]} />
              <button className="btn buy sm" type="submit">{t("welcome.save", "Save")}</button>
            </form>
            <div className="hero-btns">
              <Link prefetch={false} className="btn buy lg shim" href={`/products?pet=${me.species === "cat" ? "cats" : "dogs"}`}><ShimmerBits /><span>{named ? primaryCta.replace(/your pet/i, me.name) : primaryCta}</span><svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg><ShimmerHi /></Link>
              <Link prefetch={false} className="btn ghost lg" href="/offers">{secondaryCta}</Link>
            </div>
          </div>
        </div>
        <div className="hero-stage" ref={stage} onPointerEnter={() => { hovering.current = true; }} onPointerLeave={() => { hovering.current = false; }} onClick={() => greet(true)}>
          <button type="button" className="sr-only" onClick={(e) => { e.stopPropagation(); greet(true); }}>{she ? t("welcome.say-hi-her", "Say hi to her") : t("welcome.say-hi-him", "Say hi to him")}</button>
          <span className="hero-ball-shadow" ref={ballShadow} aria-hidden="true" />
          <div className={"hero-pet " + me.species + (cheer ? " cheer" : "") + (rigOn ? " rig-on" : "") + (crigOn ? " crig-on" : "")} data-hop={hop ? hop % 2 : undefined} ref={pet} role="img" aria-label={she ? t("welcome.cat-label", "The KUDLZ cat, a ginger tabby, sitting and smiling") : t("welcome.dog-label", "The KUDLZ hound, sitting and smiling")}>
            <span className="hero-contact" aria-hidden="true" />
            <img className={"hp-dog" + (rigOn ? " under-rig" : "")} src={img("welcome.dog-sit", "/images/pets/dog-sit.webp")} alt="" fetchPriority="high" />
            <iframe ref={rig} className={"hp-rig" + (rigOn ? " on" : "")} src={seen.dog ? "/profile-design/pets/dog-reactive.html" : undefined} title="" aria-hidden="true" tabIndex={-1} />
            <img className="hp-cat" src={img("welcome.cat-sit", "/images/pets/cat-sit-eyeless.webp")} alt="" />
            <iframe ref={crig} className={"hp-crig" + (crigOn ? " on" : "")} src={seen.cat ? "/profile-design/pets/cat-reactive.html" : undefined} title="" aria-hidden="true" tabIndex={-1} />
            <span className="cat-eyes" aria-hidden="true">{(["L", "R"] as const).map((k) => <span key={k} className={"cat-eye " + k}><img src={k === "L" ? img("welcome.cat-pupil-left", "/images/pets/cat-pupil-L.webp") : img("welcome.cat-pupil-right", "/images/pets/cat-pupil-R.webp")} alt="" /></span>)}</span>
            <img className="hp-happy" src={img("welcome.cat-ears", "/images/pets/cat-ears.webp")} alt="" />
          </div>
          <span className={"hero-ball " + me.species} ref={ball} aria-hidden="true">
            {she
              ? <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#FF7B00" /><path d="M5 14c9 4 21 3 30-3M3 22c10 5 24 4 34-4M8 31c8 3 18 3 25-3" fill="none" stroke="#00025A" strokeWidth="2.4" strokeLinecap="round" /></svg>
              : <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#FF7B00" /><path d="M7 7c8 5 8 21 0 26M33 7c-8 5-8 21 0 26" fill="none" stroke="#FFFDF8" strokeWidth="2.6" strokeLinecap="round" /></svg>}
          </span>
          <span className={"hero-fx " + me.species} aria-hidden="true">
            {say ? <b className="say" key={say.k}>{say.t}</b> : null}
            {hearts.map((h) => <i className="hx on" key={h.k} style={{ "--x": h.x + "px", "--s": h.s, "--d": h.d + "ms" } as React.CSSProperties}><Icon name="heart" /></i>)}
          </span>
          <span className="watch" style={{ "--d": "1.05s" } as React.CSSProperties}>{fine ? (she ? t("welcome.watch-cursor-her", "Move your cursor. She follows.") : t("welcome.watch-cursor-him", "Move your cursor. He follows.")) : (she ? t("welcome.watch-tap-her", "Tap her. She likes it.") : t("welcome.watch-tap-him", "Tap him. He likes it."))}</span>
        </div>
      </div>
      <div className="trust wrap">
        {TRUST.map(([i, x, y], n) => [i, heroFeatures?.[n]?.label || x, heroFeatures?.[n]?.sub || y]).map(([i, x, y]) => (
          <div className="trust-i" key={x}><span><Icon name={i} /></span><b>{x}</b><small>{y}</small></div>
        ))}
      </div>
      <span className="sr-only" role="status">{status}</span>
    </div></section>
  );
}
