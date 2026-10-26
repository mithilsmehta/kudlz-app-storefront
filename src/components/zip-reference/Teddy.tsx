"use client";
// Teddy, the KUDLZ helper chat (lib/teddy.ts has the brain). Opens from every "Ask Teddy" button, the face at the
// bottom of the scroll thread, or the face button bottom right (phones and pages without the thread).
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/zip-reference/lib/store";
import { answer, greet, type Reply } from "@/components/zip-reference/lib/teddy";
import { inr, pimg, short } from "@/components/zip-reference/lib/catalog";
import { Icon } from "./ui";

type Msg = { from: "me" | "teddy"; r: Reply };

export function Teddy() {
  const { me, add } = useSite();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const face = `/zip-reference/pets/${me.species}-head.webp`;

  const ask = (q: string) => {
    const t = q.trim();
    if (!t) return;
    setMsgs((m) => [...m, { from: "me", r: { text: t } }]);
    setText("");
    setTyping(true);
    window.setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { from: "teddy", r: answer(t, me.species) }]); }, 450);
  };

  useEffect(() => {
    const on = (e: Event) => {
      setOpen(true);
      const q = (e as CustomEvent<string | undefined>).detail;
      setMsgs((m) => (m.length ? m : [{ from: "teddy", r: greet(me.species, me.name) }]));
      if (q) window.setTimeout(() => ask(q), 50);
    };
    addEventListener("kz:teddy", on);
    return () => removeEventListener("kz:teddy", on);
  });
  useEffect(() => { if (open) window.setTimeout(() => input.current?.focus(), 250); }, [open]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, typing]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && open) setOpen(false); };
    addEventListener("keydown", key);
    document.documentElement.classList.toggle("teddy-open", open);
    return () => removeEventListener("keydown", key);
  }, [open]);

  return (
    <>
      <button className="teddy-fab" aria-label="Ask Teddy, the KUDLZ helper" aria-expanded={open} onClick={() => dispatchEvent(new CustomEvent("kz:teddy"))}><img src={face} alt="" /><span>Ask Teddy</span></button>
      <section className={"teddy" + (open ? " open" : "")} role="dialog" aria-label="Teddy, the KUDLZ helper" aria-hidden={!open}>
        <header className="teddy-head">
          <span className="teddy-av"><img src={face} alt="" /></span>
          <span><b>Teddy</b><small>KUDLZ helper · replies instantly</small></span>
          <button className="icon-btn" aria-label="Close chat" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}><Icon name="x" /></button>
        </header>
        <div className="teddy-list" ref={list} aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={"teddy-msg " + (m.from === "me" ? "me" : "bot")}>
              {m.from === "teddy" ? <span className="teddy-mini"><img src={face} alt="" /></span> : null}
              <div className="teddy-bubble">
                <p>{m.r.text}</p>
                {m.r.products?.length ? (
                  <div className="teddy-prods">{m.r.products.map((p) => (
                    <div className="teddy-prod" key={p.id}>
                      <a href={`/product/${p.id}`}><img src={pimg(p.img, 128)} alt="" /><span><b>{short(p)}</b><small>{inr(p.p)}</small></span></a>
                      <button className="btn buy sm" onClick={(e) => add(p.id, e.currentTarget)} tabIndex={open ? 0 : -1}>Add</button>
                    </div>
                  ))}</div>
                ) : null}
                {m.r.links?.length ? <div className="teddy-links">{m.r.links.map((l) => <a key={l.href + l.label} className="btn white sm" href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener">{l.label}<Icon name="arrow" /></a>)}</div> : null}
              </div>
              {m.from === "teddy" && i === msgs.length - 1 && m.r.chips?.length ? <div className="teddy-chips">{m.r.chips.map((c) => <button key={c} className="chip" onClick={() => ask(c)} tabIndex={open ? 0 : -1}>{c}</button>)}</div> : null}
            </div>
          ))}
          {typing ? <div className="teddy-msg bot"><span className="teddy-mini"><img src={face} alt="" /></span><div className="teddy-bubble typing"><i /><i /><i /></div></div> : null}
        </div>
        <form className="teddy-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask Teddy anything..." aria-label="Message Teddy" maxLength={200} tabIndex={open ? 0 : -1} />
          <button className="btn buy sm" type="submit" aria-label="Send" tabIndex={open ? 0 : -1}><Icon name="arrow" /></button>
        </form>
      </section>
    </>
  );
}
