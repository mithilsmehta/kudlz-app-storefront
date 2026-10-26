"use client";
import {useEffect,useState} from "react";
import {FOOTER} from "@/components/zip-reference/lib/content";
import {useSite} from "@/components/zip-reference/lib/store";
import {Icon, ShimmerBits, ShimmerHi} from "./ui";
import {ShopLink} from "./Header";
export function Footer() {
  const { me } = useSite();
  return (
    <footer className="site" id="footer">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand"><img src="/zip-reference/kudlz-logo-white.svg" alt="KUDLZ" width={140} height={32} />
            <a className="foot-part" href="https://charwaha.com/our-story/" target="_blank" rel="noopener"><small>A part of</small><img src="/zip-reference/brand/charwaha-dark.png" alt="Charwaha" width={94} height={29} loading="lazy" /></a><p>{FOOTER.tagline}</p>
            {/* each line opens the right app: a drafted email, the dialler (Phone Link on a PC), a WhatsApp chat (app or web) */}
            <ul className="contact">
              <li><a href={`mailto:${FOOTER.contact.email}?subject=${encodeURIComponent("Help with my KUDLZ order")}&body=${encodeURIComponent("Hi KUDLZ team,\n\nMy order number (if any): \nHow can you help: \n\nThanks!")}`}><Icon name="mail" />{FOOTER.contact.email}</a></li>
              <li><a href={`tel:${FOOTER.contact.phone.replace(/[^+\d]/g, "")}`}><Icon name="phone" />{FOOTER.contact.phone}</a></li>
              <li><a href={`https://wa.me/${FOOTER.contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi KUDLZ, I need help with ")}`} target="_blank" rel="noopener"><Icon name="chat" />WhatsApp {FOOTER.contact.whatsapp}</a></li>
            </ul>
            <div className="socials">{FOOTER.socials.map((s) => <a key={s.label} href={s.href} aria-label={s.label} target="_blank" rel="noopener" data-magnetic><Icon name={s.icon} /></a>)}</div></div>
          {FOOTER.cols.map((c) => <div key={c.title}><h6>{c.title}</h6><ul>{c.links.map(([l, h]) => <li key={l}>{
            // shop links open the products panel; other sites open in a new tab
            h === "#shop" ? <ShopLink pet={l === "Cats" ? "cat" : l === "Dogs" ? "dog" : me.species}>{l}</ShopLink>
            : <a href={h} {...(h.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{l}</a>}</li>)}</ul></div>)}
        </div>
        
        {/* bottom bar: policies, fine print under a hairline */}
        <div className="foot-bottom">
          <nav aria-label="Policies">{FOOTER.legal.map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
          <p className="foot-fine"><span>{FOOTER.legalLine.split(" Operated by ")[0]}</span><span>Operated by {FOOTER.legalLine.split(" Operated by ")[1]}</span></p>
        </div>
      </div>
    </footer>
  );
}

// The Saved drawer (the header heart): everything you hearted, with Add to bag and a heart to unsave.
export function CookieNote() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem("kz-consent")) return; } catch { return; }
    // wait for the splash to finish so it never sits on top of it
    const t = setInterval(() => { if (!document.documentElement.classList.contains("is-loading")) { clearInterval(t); setTimeout(() => setShow(true), 900); } }, 300);
    return () => clearInterval(t);
  }, []);
  const accept = () => { try { localStorage.setItem("kz-consent", "accepted"); } catch { /* private mode */ } setShow(false); };
  return (
    <div className={"cookie" + (show ? " show" : "")} role="dialog" aria-label="Cookies" aria-hidden={!show}>
      <p><b>Just a few crumbs.</b> Your bag and pets stay on this device. No tracking. <a className="link" href="/cookies" tabIndex={show ? 0 : -1}>Settings</a></p>
      <div className="cookie-btns"><button className="btn buy shim sm" onClick={accept} tabIndex={show ? 0 : -1}><ShimmerBits />Accept<ShimmerHi /></button></div>
    </div>
  );
}

export function Toast() {
  const { toastMsg } = useSite();
  const [last, setLast] = useState("");
  useEffect(() => { if (toastMsg) setLast(toastMsg); }, [toastMsg]);
  return <div className={"toast" + (toastMsg ? " show" : "")} role="status" aria-live="polite">{toastMsg || last}</div>;
}

