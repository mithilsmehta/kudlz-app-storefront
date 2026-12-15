"use client";
import {useEffect,useState} from "react";
import {FOOTER} from "@/lib/content";
import { useFooterDetails, usePageCopy, usePageImage } from "@/lib/useSiteContent";
import {useSite} from "@/lib/store";
import {useConsent} from "@/context/ConsentContext";
import {Icon, ShimmerBits, ShimmerHi} from "./ui";
import {ShopLink} from "./Header";
export function Footer() {
  const { me } = useSite();
  // every part of the footer from Strapi (Store, Footer, Page Text "Header & footer"); FOOTER fills whatever Strapi leaves empty
  const { tagline, contact, socials, cols, legal, fineStart, fineEnd, partOf, whatsappLabel } = useFooterDetails(FOOTER);
  // logos from Strapi (Page Text "Header & footer" pictures); the built-in files otherwise
  const img = usePageImage("site");
  return (
    <footer className="site" id="footer">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand"><img src={img("site.logo-white", "/images/logo/kudlz-logo-white.svg")} alt="KUDLZ" width={1303} height={378} />
            <a className="foot-part" href="https://charwaha.com/our-story/" target="_blank" rel="noopener"><small>{partOf}</small><img src={img("site.charwaha-logo-dark", "/profile-design/brand/charwaha-dark.png")} alt="Charwaha" width={94} height={29} loading="lazy" /></a><p>{tagline}</p>
            {/* each line opens the right app: a drafted email, the dialler (Phone Link on a PC), a WhatsApp chat (app or web) */}
            <ul className="contact">
              <li><a href={`mailto:${contact.email}?subject=${encodeURIComponent("Help with my KUDLZ order")}&body=${encodeURIComponent("Hi KUDLZ team,\n\nMy order number (if any): \nHow can you help: \n\nThanks!")}`}><Icon name="mail" />{contact.email}</a></li>
              <li><a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}><Icon name="phone" />{contact.phone}</a></li>
              <li><a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi KUDLZ, I need help with ")}`} target="_blank" rel="noopener"><Icon name="chat" />{whatsappLabel} {contact.whatsapp}</a></li>
            </ul>
            <div className="socials">{socials.map((s) => <a key={s.label} href={s.href} aria-label={s.label} target="_blank" rel="noopener" data-magnetic><Icon name={s.icon} /></a>)}</div></div>
          {cols.map((c) => <div key={c.title}><h6>{c.title}</h6><ul>{c.links.map(([l, h]) => <li key={l}>{
            // shop links open the products panel; other sites open in a new tab
            h === "#shop" ? <ShopLink pet={l === "Cats" ? "cat" : l === "Dogs" ? "dog" : me.species}>{l}</ShopLink>
            : <a href={h} {...(h.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{l}</a>}</li>)}</ul></div>)}
        </div>
        
        {/* bottom bar: policies, fine print under a hairline */}
        <div className="foot-bottom">
          <nav aria-label="Policies">{legal.map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
          <p className="foot-fine"><span>{fineStart}</span><span>{fineEnd}</span></p>
        </div>
      </div>
    </footer>
  );
}

// The Saved drawer (the header heart): everything you hearted, with Add to bag and a heart to unsave.
export function CookieNote() {
  // The site-wide ConsentContext record, so one choice here or on the main banner counts on every page.
  const { isReady, hasConsented, savePreferences } = useConsent();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!isReady || hasConsented) { setShow(false); return; }
    // wait for the splash to finish so it never sits on top of it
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

