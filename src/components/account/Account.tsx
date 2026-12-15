"use client";
import Link from "next/link";
// The account area: one shell (the account menu on the left, a row of
// pills on phones) around My Account, Orders, Subscriptions, Wishlist, My Pets, Wallet, KUDLZ Points, Addresses,
// Account Settings, Customer Support and Privacy & Security. Records live on this device until sign in opens.
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { byId, inr, pick, pimg, short } from "@/lib/catalog";
import { FOOTER } from "@/lib/content";
import { observeReveals } from "@/lib/motion";
import { useSite } from "@/lib/store";
import { clearDevice, day, POINT_RATE, today, uid, useStored, type Address, type Details, type Order, type OrderStatus, type PointsTx, type Ticket, type WalletTx } from "@/lib/account";
import { Icon } from "@/components/ui";
import {useAccountData} from "./useAccountData";
import { useAuth } from "@/context/AuthContext";
import { PageFrame } from "@/components/DocPage";
import { kdz, loadParent, nm, PHOTO, since, saveParent, thumb, type Parent, type Pet } from "./ProfileData";

export type AccountKey = "account" | "orders" | "subscriptions" | "wishlist" | "pets" | "reminders" | "wallet" | "points" | "addresses" | "settings" | "support" | "privacy";
const NAV: [AccountKey, string, string, string, string][] = [
  ["account", "/profile", "user", "My Account", "Your day, pets and details"],
  // Hidden for now: ["subscriptions", "/profile/subscriptions", "refresh", "Subscriptions", "Food that arrives on its own"],
  ["pets", "/profile/pets", "paw", "My Pets", "Profiles and their usual food"],
  ["reminders", "/profile/reminders", "bell", "Reminders", "Vaccines, deworming, vet visits"],
  ["addresses", "/addresses", "pin", "Addresses", "Where deliveries go"],
  ["settings", "/account-settings", "settings", "Account Settings", "Name, sign-in and privacy"],
  ["support", "/support", "support", "Customer Support", "A helping hand when you need one"],
];
const STATUS: Record<OrderStatus, string> = { processing: "Processing", shipped: "Shipped", delivered: "Delivered", canceled: "Canceled" };
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- the shell
export function AccountShell({ page, children }: { page: AccountKey; children: ReactNode }) {
  const { toast, wish, cart } = useSite();
  const { user, logout, details, points: pointBalance } = useAccountData();
  const [parent, setParent] = useState<Parent>({ name: "" });
  useEffect(() => {
    setParent(loadParent());
    // these pages have no splash; links like "#care" go back to the home page
    document.documentElement.classList.remove("is-loading");
    document.documentElement.classList.add("ready");
    const go = (e: MouseEvent) => {
      const h = (e.target as Element).closest?.("a")?.getAttribute("href");
      if (!e.defaultPrevented && h?.startsWith("#") && h.length > 1 && !document.getElementById(h.slice(1))) { e.preventDefault(); location.href = "/" + h; }
    };
    addEventListener("click", go);
    return () => removeEventListener("click", go);
  }, []);
  useEffect(() => { observeReveals(); });
  const full = [details?.first || parent.name, details?.last].filter(Boolean).join(" ");
  const initials = full.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  const photo = async (f?: File) => {
    if (!f) return;
    try { const n = { ...parent, photo: await thumb(f) }; setParent(n); saveParent(n); toast("Photo changed."); }
    catch { toast("That file is not a picture we can read. Try a JPG or PNG."); }
  };
  const cur = (k: AccountKey) => (k === page || (k === "settings" && page === "privacy") ? "page" : undefined);
  return (
    <main id="main" className={"pf ac wrap acp-" + page}>
      <div className="ac-top"><p>Your pets, your orders, and all the little things in between.</p><Link className="link" href="/">Back to the shop <Icon name="arrow" /></Link></div>
      <aside className="pf-side ac-side">
        <div className="ac-me sq">
          <label className="ac-av" title="Change your photo">
            {parent.photo ? <img src={parent.photo} alt="Your photo" width={44} height={44} /> : initials ? <b>{initials}</b> : <Icon name="user" />}
            <input className="sr" type="file" accept="image/png, image/jpeg, image/webp" aria-label="Change your photo" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <span><b>{full || "Pet parent"}</b><small>{details?.email || "Saved on this device"}</small></span>
        </div>
        <div className="ac-mini sq">{([["Saved", wish.length, "/wishlist"], ["In bag", Object.values(cart).reduce((a, b) => a + b, 0), "/cart"], ["Points", (pointBalance ?? 0), "/profile/points"]] as const).map(([l, n, h]) => <a key={l} href={h}><b>{n.toLocaleString("en-IN")}</b><small>{l}</small></a>)}</div>
        <nav className="ac-nav sq" aria-label="My account">
          {NAV.map(([k, href, ic, label, sub]) => <a key={k} href={href} aria-current={cur(k)}><Icon name={ic} /><span><b>{label}</b><small>{sub}</small></span></a>)}
        </nav>
        {user ? <button type="button" className="btn navy ac-out" onClick={() => void logout()}><Icon name="logout" />Log out</button> : null}
      </aside>
      <nav className="ac-tabs" aria-label="My account">
        <div>{NAV.map(([k, href, ic, label]) => <a key={k} href={href} aria-current={cur(k)}><Icon name={ic} />{label}</a>)}</div>
      </nav>
      <div className="ac-main">{children}</div>
    </main>
  );
}

function Head({ kick, title, line, act }: { kick: string; title: string; line?: string; act?: ReactNode }) {
  return (
    <header className="ac-head" data-reveal>
      <div><p className="ps-kick">{kick}</p><h1>{title}</h1>{line ? <p className="ps-line">{line}</p> : null}</div>
      {act ? <div className="ac-head-act">{act}</div> : null}
    </header>
  );
}
const Empty = ({ icon, title, line, children }: { icon: string; title: string; line: string; children?: ReactNode }) => (
  <div className="ac-empty sq" data-reveal><span className="ac-empty-ic"><Icon name={icon} /></span><h3>{title}</h3><p>{line}</p>{children}</div>
);
const Note = () => <p className="ac-note"><Icon name="lock" />Saved on this device until phone sign in opens.</p>;
function Filter<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, number?][]; onChange: (v: T) => void }) {
  return <div className="chips ac-filter" role="group" aria-label={label}>{options.map(([v, l, n]) => <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => onChange(v)}>{l}{n != null ? <span className="n">{n}</span> : null}</button>)}</div>;
}
// two taps for anything that cannot be undone, like the rest of the site
function useSure() {
  const [sure, setSure] = useState<string | null>(null);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(null), 4500); return () => clearTimeout(t); }, [sure]);
  return { sure, ask: (id: string, then: () => void) => { if (sure === id) { setSure(null); then(); } else setSure(id); } };
}
const Badge = ({ s }: { s: OrderStatus }) => <span className={"ac-badge s-" + s}>{STATUS[s]}</span>;

// ---------------------------------------------------------------- /profile
// The day on the hero card: pick a part of the day and the tip, the greeting, the sky and the sun all follow it.
type Slot = "morning" | "noon" | "evening" | "night";
const SLOTS: [Slot, string][] = [["morning", "Morning"], ["noon", "Noon"], ["evening", "Evening"], ["night", "Night"]];
const slotOf = (h: number): Slot => (h >= 5 && h < 12 ? "morning" : h < 17 && h >= 12 ? "noon" : h >= 17 && h < 21 ? "evening" : "night");
const HI: Record<Slot, string> = { morning: "Good morning", noon: "Good afternoon", evening: "Good evening", night: "Good night" };
const TIP: Record<Slot, (n: string, cat: boolean) => string> = {
  morning: (n, cat) => (cat ? `Fresh water and a small breakfast. ${n} will nap better for it.` : `Walk first, breakfast after. ${n[0]!.toUpperCase() + n.slice(1)} digests better that way.`),
  noon: (n, cat) => (cat ? `Midday heat: keep ${n}'s water bowl full and the sunny window shaded.` : `Midday heat: keep ${n}'s water bowl full and walks short.`),
  evening: (n, cat) => (cat ? `Play time. Ten minutes with a feather toy keeps ${n} sharp.` : `Golden hour is walk hour. A slow sniff-about counts too.`),
  night: (n) => `Lights low, bowl washed. A quiet night for ${n}.`,
};

function Overview() {
  const { wish, me, setMe } = useSite();
  const {user, orders, wallet: walletBalance, points: pointBalance, details, pets, activeId, setActivePetId} = useAccountData();
  const { isLoading } = useAuth();
  const [now, setNow] = useState<{ slot: Slot; date: string } | null>(null);
  const [slot, setSlot] = useState<Slot>("noon");
  const { toast } = useSite();
  useEffect(() => {
    const d = new Date(), s = slotOf(d.getHours());
    setNow({ slot: s, date: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) });
    setSlot(s);
  }, []);
  const active = pets.find(p => p.id === activeId) ?? pets.find((p) => me.set && p.name && p.name === me.name) ?? pets.find((p) => p.species === me.species) ?? pets[0];
  const petName = active?.name || (active?.species === "cat" || (!active && me.species === "cat") ? "your cat" : "your dog");
  const isCat = (active?.species ?? me.species) === "cat";
  const name = [details?.first, details?.last].filter(Boolean).join(" ");
  const stats: [string, string, string, string, string][] = [
    ["box", "Orders", String(orders.length), "/orders", ""],
    ["heart", "Wishlist", String(wish.length), "/wishlist", ""],
    ["wallet", "Wallet balance", walletBalance === null ? "\u2014" : inr(walletBalance), "/profile/wallet", "warm"],
    ["coins", "Loyalty points", pointBalance === null ? "\u2014" : pointBalance.toLocaleString("en-IN"), "/profile/points", "cool"],
  ];
  const stage = (p: Pet) => { const a = parseFloat(p.age); return isNaN(a) ? "" : a < 1 ? (p.species === "dog" ? "Puppy" : "Kitten") : a >= (p.species === "dog" ? 7 : 10) ? "Senior" : "Adult"; };
  return (
    <>
      <header className="ac-hero sq" data-t={slot} data-pet={isCat ? "cat" : "dog"} data-reveal>
        <div className="ac-hero-copy">
          <p className="ps-kick">{now?.date ?? " "}</p>
            <h1>{user ? <>{HI[slot]}{details?.first ? `, ${details.first}` : ""}</> : "Hello"}</h1>
            {user
              ? <p className="ac-tip" key={slot}>{TIP[slot](petName, isCat)}</p>
              : <p className="ac-tip">Sign in to track orders, save favourites and check out faster.</p>}
          {user || isLoading ? null : <div className="ac-auth">
            <a className="btn navy" href="/login?next=/profile"><Icon name="login" />Sign In</a>
            <a className="btn white" href="/register?next=/profile"><Icon name="userplus" />Register</a>
          </div>}
          <div className="ac-day" role="group" aria-label="Your day">
            {SLOTS.map(([v, l]) => <button key={v} type="button" aria-pressed={slot === v} onClick={() => setSlot(v)}>{l}{now?.slot === v ? <i className="ac-now" aria-label="(now)" /> : null}</button>)}
          </div>
        </div>
        <div className="ac-sky" aria-hidden="true">
          <img className="ac-hp dog" src="/profile-design/pets/dog-sit.webp" width={760} height={1071} alt="" />
          <img className="ac-hp cat" src="/profile-design/pets/cat-sit.webp" width={760} height={1214} alt="" />
        </div>
      </header>
      {user ? <>
      <div className="ac-stats four" data-reveal-stagger>
        {stats.map(([ic, l, v, h, t]) => <a key={l} className={"ac-stat sq " + t} href={h} data-reveal><span className="ac-stat-ic"><Icon name={ic} /></span><Icon name="arrow" className="ico ac-go" /><small>{l}</small><b>{v}</b></a>)}
      </div>
      <section className="ac-sec" aria-labelledby="ov-pets" data-reveal>
        <div className="row-head"><h2 id="ov-pets">Your family</h2><Link className="link" href="/profile/pets">Manage pets <Icon name="arrow" /></Link></div>
        <ul className="ac-family">
          {pets.map((p) => (
            <li key={p.id}><button type="button" className={"ac-fam sq" + (p === active ? " on" : "")} aria-pressed={p === active} onClick={() => { setActivePetId(p.id); setMe({ name: p.name, species: p.species, set: true }); toast(`The shop is now about ${p.name || (p.species === "dog" ? "your dog" : "your cat")}.`); }}>
              <img src={p.photo ?? PHOTO[p.species]} width={76} height={76} alt="" />
              <span className="grow"><small className="ac-fam-id">{kdz(p)}</small><b>{nm(p)}{p === active ? <Icon name="heart" /> : null}</b><small>{[p.breed || (p.species === "dog" ? "Dog" : "Cat"), stage(p)].filter(Boolean).join(" · ")}</small>
                <em className="ac-fam-since"><Icon name="paw" />On KUDLZ since {since(p)}</em></span>
            </button></li>
          ))}
          <li><a className="ac-fam add sq" href="/onboarding"><Icon name="plus" /><b>{pets.length ? "Add to the family" : "Add your first pet"}</b></a></li>
        </ul>
      </section>
      <section className="ac-sec" aria-labelledby="ov-orders" data-reveal>
        <div className="row-head"><h2 id="ov-orders">Recent orders</h2>{orders.length ? <a className="link" href="/orders">View all <Icon name="arrow" /></a> : null}</div>
        <div className="ac-card sq">
          {orders.length ? <ul className="ac-olist">{orders.slice(0, 3).map((o) => <li key={o.no}><a href={`/order/${o.id}`}><span className="ac-thumbs">{o.items.slice(0, 3).map((x) => { const p = byId.get(x.id); return x.thumbnail || p ? <img key={x.id} src={x.thumbnail || pimg(p!.img, 128)} width={44} height={44} alt="" /> : null; })}</span><span><b>Order {o.no}</b><small>Placed on {day(o.at)}</small></span><span className={"ac-badge s-" + o.status}>{o.status.charAt(0).toUpperCase() + o.status.slice(1)}</span><b className="ac-amt">{inr(o.total)}</b></a></li>)}</ul>
            : <div className="ac-mini-empty center"><span className="ac-empty-ic"><Icon name="box" /></span><b>No orders yet</b><p>Once you place an order it will show up here.</p><a className="btn navy sm" href="/products">Start shopping</a></div>}
        </div>
      </section>
      <section className="ac-sec" aria-labelledby="ov-me" data-reveal>
        <div className="row-head"><h2 id="ov-me">My details</h2><a className="link" href="/account-settings">Edit <Icon name="arrow" /></a></div>
        <dl className="ac-card ac-grid4 sq">
          {([["Name", name, "Add your name"], ["Email", details?.email ?? "", "Add an email"], ["Phone", details?.phone ?? "", "Add a phone number"], ["Member since", details?.since ? new Date(details.since).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "", "Starts with your first order"]] as const).map(([k, v, e]) => (
            <div key={k}><dt>{k}</dt><dd className={v ? "" : "muted"}>{v || e}</dd></div>
          ))}
        </dl>
      </section>
      </> : null}
    </>
  );
}


export default function AccountPage() { return <AccountShell page="account"><Overview /></AccountShell> }
