"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createPet, updatePet, deletePet, getCustomerOrders, type Order, type PetDraft } from "@/lib/api";
import { useActivePet } from "@/context/ActivePetContext";
import { useAuth } from "@/context/AuthContext";
import type { PetKey } from "@/components/profile-design/lib/content";
import { fromLive, pick } from "@/components/profile-design/lib/catalog";
import type { P } from "@/components/profile-design/lib/products";
import { loadCatalogue } from "@/lib/useCatalogue";
import { formatCurrency } from "@/lib/currency";
import { formatOrderReference } from "@/lib/order-reference";
import { formatOrderDate, getStatusDisplay } from "@/lib/orderStatus";
import { ageSummary, personalityLabel, petTypeLabel } from "@/lib/pets";
import { COVERS, passportNo } from "@/components/onboarding/PetPassport";
import { observeReveals } from "@/components/profile-design/lib/motion";
import { useSite } from "@/components/profile-design/lib/store";
import ProfileSidebar from "./ProfileSidebar";
import ProfileDay from "./ProfileDay";
import ProfileHeading from "./ProfileHeading";
import Spinner from "@/components/Spinner";
import { Icon, ProductCard, Rail } from "./ui";

type Item = { id: string; name: string; due: string; every: number };
type Pet = { id: string; name: string; species: PetKey; breed: string; age: string; weight: string; sex?: "m" | "f"; photo?: string; book?: Item[]; usual?: string; freq?: number; sub?: boolean };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = (days: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + days); return ymd(d); };
const at = (s: string) => new Date(s + "T00:00:00");
const daysTo = (s: string) => Math.round((at(s).getTime() - at(ymd(new Date())).getTime()) / 864e5);
const when = (n: number) => (n < 0 ? `Overdue by ${-n} day${n === -1 ? "" : "s"}` : n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : n < 14 ? `Due in ${n} days` : n < 60 ? `Due in ${Math.round(n / 7)} weeks` : `Due in ${Math.round(n / 30)} months`);
const nice = (s: string) => at(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
/** Days until the next birthday from an ISO date, or null when none is saved. */
const birthdayIn = (iso?: string | null) => {
  // Read month/day straight from the string: new Date("YYYY-MM-DD") is UTC and lands on the previous day west of UTC.
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return null;
  const month = +m[2] - 1, day = +m[3], now = at(ymd(new Date()));
  // 29 Feb falls on 28 Feb in non-leap years, not 1 Mar.
  const on = (y: number) => new Date(y, month, Math.min(day, new Date(y, month + 1, 0).getDate()));
  let next = on(now.getFullYear());
  if (next < now) next = on(now.getFullYear() + 1);
  return Math.round((+next - +now) / 864e5);
};
// Names saved in all caps read as shouting in a greeting; show them in normal case (the saved value is untouched).
const proper = (s: string) => (s && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, sep, c) => sep + c.toUpperCase()) : s);
const names = (list: string[]) => (list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const REPEAT: [number, string][] = [[0, "Does not repeat"], [30, "Every month"], [90, "Every 3 months"], [180, "Every 6 months"], [365, "Every year"]];

const PHOTO: Record<PetKey, string> = { dog: "/profile-design/photos/indie-dog-orange.webp", cat: "/profile-design/photos/tabby-cat-navy.webp" };
const nm = (p: Pet) => p.name || (p.species === "dog" ? "Your dog" : "Your cat");
const sexOf = (p: Pet) => p.sex ?? (p.species === "dog" ? "m" : "f");
// Device-saved pet extras (reminders, age, weight), keyed per account.
const load = (key = "kz-pets"): Pet[] => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as Pet[]).map((p) => (p.book ? p : { ...p, book: [] })) : [];
  } catch { return []; }
};
const save = (p: Pet[], key = "kz-pets") => { try { localStorage.setItem(key, JSON.stringify(p)); } catch {  } };

type AccountSection = { title: string; description: string; content: ReactNode };

export default function ProfilePage({ accountSection, remindersOnly = false, remindersReady = true }: { accountSection?: AccountSection; remindersOnly?: boolean; remindersReady?: boolean } = {}) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { pets: accountPets, activePet, isLoading: petsLoading, refreshPets, setActivePetId } = useActivePet();
  const petStorageKey = user ? `kz-pets-${user.id}` : "kz-pets";
  const syncQueue = useRef<Promise<void>>(Promise.resolve());
  const { setMe, wish, toast } = useSite();
  const overview = !remindersOnly && !accountSection;
  const [pets, setPets] = useState<Pet[]>([]);
  const [active, setActive] = useState("");
  const [row, setRow] = useState<string | null>(null);
  const [draft, setDraft] = useState<Item | null>(null);
  const [sureRow, setSureRow] = useState<string | null>(null);
  // Live catalogue in the card shape, and the latest orders; null until each arrives.
  const [live, setLive] = useState<P[] | null>(null);
  // Saved items are looked up here, out-of-stock ones included, so a wishlist never silently empties.
  const [liveAll, setLiveAll] = useState<P[]>([]);
  const [orders, setOrders] = useState<Order[] | null | "error">(null);
  const [ordersTry, setOrdersTry] = useState(0);

  useEffect(() => {
    document.documentElement.classList.remove("is-loading");
    document.documentElement.classList.add("ready");
    const go = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      const h = a?.getAttribute("href");
      if (!e.defaultPrevented && h?.startsWith("#") && h.length > 1) { e.preventDefault(); location.href = "/" + h; }
    };
    addEventListener("click", go);
    return () => removeEventListener("click", go);
  }, []);
  useEffect(() => {
    if (user && petsLoading) return;
    const local = load(petStorageKey);
    const list: Pet[] = user ? accountPets.filter(p => p.type === "dog" || p.type === "cat").map(p => {
      const saved = local.find(x => x.id === p.id);
      const species = p.type as PetKey;
      const years = p.birthday ? Math.max(0, (Date.now() - new Date(p.birthday).getTime()) / 31557600000).toFixed(1).replace(/\.0$/, "") : "";
      return { ...saved, id: p.id, name: p.name, species, breed: p.breed || "", age: saved?.age || years, weight: saved?.weight || "", sex: p.gender === "female" ? "f" : "m", photo: p.avatar_url || saved?.photo, book: saved?.book || [] };
    }) : local;
    setPets(list);
    setActive(current => list.some(p => p.id === current) ? current : activePet?.id ?? list[0]?.id ?? "");
    // A shopping-name change must not reload stale server records over an edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, petsLoading, accountPets, petStorageKey]);
  useEffect(() => {
    if (activePet) setActive(activePet.id);
  }, [activePet?.id]);
  useEffect(() => {
    if (!overview) return;
    let on = true;
    loadCatalogue().then((all) => {
      if (!on) return;
      setLive(all.map((p) => fromLive(p)).filter((p): p is P => !!p));
      setLiveAll(all.map((p) => fromLive(p, { includeOutOfStock: true })).filter((p): p is P => !!p));
    }).catch(() => { if (on) setLive([]); });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!overview || !user) return;
    let on = true;
    setOrders(null);
    getCustomerOrders({ rethrow: true }).then((all) => { if (on) setOrders(all); }, () => { if (on) setOrders("error"); });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, ordersTry]);
  useEffect(() => { observeReveals(); }, [active, wish.length, live]);
  useEffect(() => { setRow(null); setDraft(null); setSureRow(null); }, [active]);
  useEffect(() => { if (!sureRow) return; const t = setTimeout(() => setSureRow(null), 4500); return () => clearTimeout(t); }, [sureRow]);

  const pet = pets.find((p) => p.id === active) ?? pets[0];
  const liveById = new Map((live ?? []).map((p) => [p.id, p]));
  const allById = new Map(liveAll.map((p) => [p.id, p]));
  const saved = wish.map((id) => allById.get(id) ?? liveById.get(id)).filter(Boolean);
  const species: PetKey = activePet?.type === "cat" ? "cat" : "dog";
  const picks = pick(species, "adult", undefined, 10, live ?? []);
  const book = pet?.book ?? [];
  const sorted = [...book].sort((a, b) => a.due.localeCompare(b.due));
  const family = accountPets.map((p) => p.name).filter(Boolean);
  const upcoming = pets.flatMap((p) => (p.book ?? []).map((it) => ({ it, p }))).sort((a, b) => a.it.due.localeCompare(b.it.due)).slice(0, 3);

  const commitPets = (next: Pet[], msg?: string) => {
    const previous = pets;
    setPets(next); save(next, petStorageKey);
    if (!user) { if (msg) toast(msg); return; }
    syncQueue.current = syncQueue.current.then(async () => {
      const synced = [...next];
      const fields = (p: Pet): Partial<PetDraft> => ({ name: p.name, type: p.species, breed: p.breed, gender: sexOf(p) === "f" ? "female" : "male", avatar_url: p.photo || null });
      for (let i = 0; i < synced.length; i++) {
        const p = synced[i], before = previous.find(x => x.id === p.id);
        if (!before) {
          const created = await createPet(fields(p) as PetDraft);
          synced[i] = { ...p, id: created.id };
          setActive(created.id); setActivePetId(created.id);
        } else if (JSON.stringify(fields(before)) !== JSON.stringify(fields(p))) {
          await updatePet(p.id, fields(p));
        }
      }
      for (const p of previous) if (!next.some(x => x.id === p.id)) await deletePet(p.id);
      setPets(synced); save(synced, petStorageKey);
      await refreshPets({ silent: true });
      if (msg) toast(msg);
    }).catch(() => {
      setPets(previous); save(previous, petStorageKey);
      const restored = previous.find(p => p.id === active);
      if (restored) setMe({ name: restored.name, species: restored.species, set: true });
      toast("Could not save your pet. Please try again.");
    });
  };
  const patch = (p: Partial<Pet>, msg?: string) => {
    if (!pet) return;
    const nextPet = { ...pet, ...p };
    commitPets(pets.map((x) => (x.id === pet.id ? nextPet : x)), msg);
    if ("name" in p || "species" in p) setMe({ name: nextPet.name, species: nextPet.species, set: true });
  };
  const choose = (p: Pet) => { setActive(p.id); if (user) setActivePetId(p.id); setMe({ name: p.name, species: p.species, set: true }); };

  const openRow = (it: Item | null) => { setRow(it ? it.id : "new"); setDraft(it ?? { id: "b" + Date.now(), name: "", due: plus(7), every: 0 }); };
  const saveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pet || !draft) return;
    const d = { ...draft, name: draft.name.trim().replace(/[<>]/g, "").slice(0, 40) };
    if (!d.name || !d.due) { toast("Give the reminder a name and a date."); return; }
    patch({ book: book.some((b) => b.id === d.id) ? book.map((b) => (b.id === d.id ? d : b)) : [...book, d] }, `Reminder saved. ${when(daysTo(d.due))}.`);
    setRow(null); setDraft(null);
  };
  const doneRow = (it: Item) => {
    if (!it.every) { patch({ book: book.filter((b) => b.id !== it.id) }, `${it.name} done and cleared.`); return; }
    const next = plus(it.every, at(daysTo(it.due) < 0 ? ymd(new Date()) : it.due));
    patch({ book: book.map((b) => (b.id === it.id ? { ...b, due: next } : b)) }, `Done. Next ${it.name.toLowerCase()}: ${nice(next)}.`);
  };
  const delRow = (it: Item) => { if (sureRow !== it.id) { setSureRow(it.id); return; } patch({ book: book.filter((b) => b.id !== it.id) }, `${it.name} removed.`); setRow(null); setDraft(null); setSureRow(null); };
  // Saved items first, else live in-stock picks for the active pet; hidden when there is nothing to show.
  const shown = saved.length ? saved : picks;
  const picksBlock = live === null ? <p className="muted pf-ov-picks" role="status">Loading picks…</p> : shown.length ? (
    <div className="rail-block">
      <div className="row-head"><h3 className="h-md">{saved.length ? "Saved for later" : `Picks for ${activePet?.name || `your ${species}`}`}</h3>{saved.length ? null : <span className="muted">Tap a heart to save one</span>}</div>
      <Rail>{shown.map((p) => <ProductCard key={p!.id} p={p!} />)}</Rail>
    </div>
  ) : null;
  const wellnessBook = pet ? (
<div className="pf-card sq" id="wellness" tabIndex={-1}>
              <div className="row-head"><h3>Wellness book</h3><span className="tag">{sorted.length ? `${sorted.length} reminder${sorted.length === 1 ? "" : "s"}` : "Nothing yet"}</span></div>
              <ul className="pf-book">
                {sorted.map((it) => {
                  const n = daysTo(it.due), soon = n <= 30;
                  return row === it.id && draft ? (
                    <li key={it.id} className="edit">{reminderForm(draft, setDraft, saveRow, () => { setRow(null); setDraft(null); }, () => delRow(it), sureRow === it.id)}</li>
                  ) : (
                    <li key={it.id}>
                      <span className={"pf-dot" + (soon ? " o" : "")} />
                      <span className="grow"><b>{it.name}</b><small className={n < 0 ? "late" : ""}>{when(n)} · {nice(it.due)}{it.every ? ` · ${REPEAT.find((r) => r[0] === it.every)?.[1].toLowerCase() ?? "repeats"}` : ""}</small></span>
                      <button className="pf-mini ok" aria-label={`Mark ${it.name} done`} title="Mark done" onClick={() => doneRow(it)}><Icon name="check" /></button>
                      <button className="pf-mini" aria-label={`Edit ${it.name}`} title="Edit" onClick={() => openRow(it)}><Icon name="pen" /></button>
                    </li>
                  );
                })}
                {row === "new" && draft ? <li className="edit">{reminderForm(draft, setDraft, saveRow, () => { setRow(null); setDraft(null); })}</li> : null}
              </ul>
              {row !== "new" ? <button className="btn white sm" onClick={() => openRow(null)}><Icon name="plus" />Add a reminder</button> : null}
            </div>
  ) : null;

  return (
    <div className="pf wrap pf-reference">
      <div className="pf-account-top"><p>Your pets, your orders, and all the little things in between.</p><Link className="link" href="/">Back to the shop <Icon name="arrow" /></Link></div>
      <ProfileSidebar />

      <section className="pf-main" aria-labelledby={remindersOnly ? "pf-reminders-heading" : accountSection ? "pf-section-heading" : "pf-overview"}>
        {remindersOnly ? <>
          <header className="pf-section-head">
            <span className="tag">Their everyday care</span>
            <ProfileHeading id="pf-reminders-heading">Reminders</ProfileHeading>
            <p>Vaccinations, deworming, and the little things that keep them well. Keep their next check-in close.</p>
          </header>
          {!remindersReady || petsLoading ? <div className="pf-section-loading"><Spinner label="Loading reminders" /></div> : pet ? <>
            <div className="pf-reminder-pets">
              <div><h2>{nm(pet)}&apos;s care calendar</h2><p>A little planning. A lot of love.</p></div>
              <div className="pf-switch" role="group" aria-label="Reminders for">
                {pets.map(p => <button key={p.id} aria-pressed={p.id === active} onClick={() => choose(p)}><img src={p.photo ?? PHOTO[p.species]} alt="" />{nm(p)}</button>)}
              </div>
            </div>
            <div className="pf-reminders-book">{wellnessBook}</div>
            <p className="tiny">Reminders are saved on this device.</p>
          </> : <div className="pf-reminders-empty pf-card sq">
            <img src="/profile-design/pets/dog-head.webp" alt="" width={110} height={110} />
            <h2>A little care starts here.</h2><p>Add a pet to keep their reminders together.</p>
            <button className="btn navy" onClick={() => router.push("/onboarding")}>Add your pet<Icon name="plus" /></button>
          </div>}
        </> : accountSection ? <>
          <header className="pf-section-head">
            <span className="tag">My account</span>
            <ProfileHeading id="pf-section-heading">{accountSection.title}</ProfileHeading>
            <p>{accountSection.description}</p>
          </header>
          <div className="pf-section-content">{accountSection.content}</div>
        </> : authLoading ? <div className="pf-section-loading"><Spinner label="Loading your account" /></div> : !user ? <>
          <ProfileDay orders={null} />
          <div className="pf-card sq pf-ov-signin">
            <img src="/profile-design/pets/dog-head.webp" alt="" width={88} height={88} />
            <div><h2>Sign in to see everything</h2><p>Your orders, pet passports and rewards follow you on every device.</p></div>
            <button className="btn navy" onClick={() => router.push("/login?next=/profile")}>Sign in with OTP<Icon name="arrow" /></button>
          </div>
          {picksBlock}
        </> : <>
          <ProfileDay orders={Array.isArray(orders) ? orders.length : null} />

          <div className="pf-card sq pf-ov-pets">
            <div className="row-head"><h3>{accountPets.length ? "Your family" : "Your pets"}</h3><button className="link" onClick={() => router.push("/profile/pets")}>Manage pets<Icon name="arrow" /></button></div>
            {petsLoading ? <div className="pf-ov-skel" role="status" aria-label="Loading your pets" /> : <ul>
              {accountPets.map((p) => {
                const cover = p.type === "cat" ? "cat" : "dog";
                const bday = birthdayIn(p.birthday);
                const since = p.created_at ? new Date(p.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : null;
                const traits = (p.personality ?? []).slice(0, 3).map(personalityLabel);
                return <li key={p.id}><button className="pf-ov-pet sq" style={COVERS[cover]} onClick={() => { setActivePetId(p.id); router.push("/profile/pets"); }} aria-label={`Open ${p.name}'s passport`}>
                  <img src={p.avatar_url || PHOTO[cover]} alt="" />
                  <span className="pf-ov-pet-id">
                    <small>{passportNo(p.name, p.type)}</small>
                    <b>{p.name}<Icon name="heart" /></b>
                    <em>{[p.breed || petTypeLabel(p.type), ageSummary(p)].filter(Boolean).join(" · ")}</em>
                  </span>
                  {traits.length || bday !== null || since ? <span className="pf-ov-pet-notes">
                    {traits.map((t) => <i key={t}>{t}</i>)}
                    {bday !== null ? <i className="bday"><Icon name="cake" />{bday === 0 ? "Birthday today!" : `Birthday in ${bday} day${bday === 1 ? "" : "s"}`}</i> : null}
                    {since ? <i><Icon name="paw" />On Kudlz since {since}</i> : null}
                  </span> : null}
                </button></li>;
              })}
              <li><button className="pf-ov-add sq" onClick={() => router.push("/onboarding")}><Icon name="plus" />{accountPets.length ? "Add to the family" : "Add your first pet"}</button></li>
            </ul>}
          </div>

          <div className="pf-ov-grid">
            <div className="pf-card sq">
              <div className="row-head"><h3>Recent orders</h3><button className="link" onClick={() => router.push("/orders")}>All orders<Icon name="arrow" /></button></div>
              {orders === null ? <p className="muted" role="status">Loading your orders…</p> : orders === "error" ? <div className="pf-ov-empty" role="alert"><p>We couldn&apos;t load your orders just now.</p><button className="btn white sm" onClick={() => setOrdersTry((n) => n + 1)}><Icon name="refresh" />Try again</button></div> : orders.length ? <ul className="pf-ov-orders">
                {orders.slice(0, 3).map((o) => {
                  const status = getStatusDisplay(o).label;
                  return <li key={o.id}><a href={`/order/${o.id}`}>
                    {o.items?.[0]?.thumbnail ? <img src={o.items[0].thumbnail} alt="" /> : <span className="pf-ov-ph"><Icon name="bag" /></span>}
                    <span className="grow"><b>{formatOrderReference(o)}</b><small>{formatOrderDate(o.created_at)} · {o.items?.length ?? 0} item{o.items?.length === 1 ? "" : "s"}</small></span>
                    <span className="pf-ov-end"><b>{formatCurrency(o.total, o.currency_code)}</b><small data-status={status}>{status}</small></span>
                  </a></li>;
                })}
              </ul> : <div className="pf-ov-empty"><p>No orders yet.{family.length ? ` ${names(family)}'s first treat is a tap away.` : ""}</p><button className="btn white sm" onClick={() => router.push("/products")}>Start shopping<Icon name="arrow" /></button></div>}
            </div>

            <div className="pf-card sq">
              <div className="row-head"><h3>Coming up</h3><button className="link" onClick={() => router.push("/profile/reminders")}>Reminders<Icon name="arrow" /></button></div>
              {petsLoading ? <p className="muted" role="status">Loading reminders…</p> : upcoming.length ? <ul className="pf-book">
                {upcoming.map(({ it, p }) => {
                  const n = daysTo(it.due);
                  return <li key={p.id + it.id}><span className={"pf-dot" + (n <= 30 ? " o" : "")} /><span className="grow"><b>{it.name}</b><small className={n < 0 ? "late" : ""}>{nm(p)} · {when(n)} · {nice(it.due)}</small></span></li>;
                })}
              </ul> : <div className="pf-ov-empty"><p>{family.length ? `Nothing due for ${names(family)} yet. Add their next vaccine, deworming or vet visit so it is never missed.` : "No reminders yet. Keep vaccines, deworming and vet visits on time."}</p><button className="btn white sm" onClick={() => router.push("/profile/reminders")}><Icon name="plus" />Add a reminder</button></div>}
            </div>

            <div className="pf-card sq pf-ov-me">
              <div className="row-head"><h3>About you</h3><button className="link" onClick={() => router.push("/account-settings")}>Edit<Icon name="pen" /></button></div>
              {family.length ? <p className="pf-ov-parent"><Icon name="heart" />Pet parent to {names(family)}</p> : null}
              <dl>
                <div><dt>Name</dt><dd>{proper([user.first_name, user.last_name].filter(Boolean).join(" ")) || "Add your name"}</dd></div>
                <div><dt>Email</dt><dd>{user.email || "Add an email"}</dd></div>
                <div><dt>Phone</dt><dd>{user.phone || "Add a phone number"}</dd></div>
              </dl>
              <button className="btn white sm" onClick={() => router.push("/privacy-security")}><Icon name="shield" />Privacy &amp; security</button>
            </div>
          </div>

          {picksBlock}
        </>}
      </section>
    </div>
  );
}

function reminderForm(d: Item, set: (i: Item) => void, onSave: (e: React.FormEvent) => void, onCancel: () => void, onDelete?: () => void, sure?: boolean) {
  return (
    <form className="pf-rem" onSubmit={onSave} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}>
      <label>What<input name="reminder" autoComplete="off" autoFocus value={d.name} maxLength={40} placeholder="e.g. Vet visit" onChange={(e) => set({ ...d, name: e.target.value })} /></label>
      <label>Date<input type="date" value={d.due} onChange={(e) => set({ ...d, due: e.target.value })} /></label>
      <label>Repeat<select value={d.every} onChange={(e) => set({ ...d, every: +e.target.value })}>{REPEAT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <div className="btns"><button className="btn navy sm" type="submit">Save</button><button className="btn white sm" type="button" onClick={onCancel}>Cancel</button>{onDelete ? <button className={"btn danger sm" + (sure ? " sure" : "")} type="button" onClick={onDelete}>{sure ? "Tap again to delete" : "Delete"}</button> : null}</div>
    </form>
  );
}

