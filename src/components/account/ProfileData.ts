import type {PetKey} from "@/lib/content";
export type Item = { id: string; name: string; due: string; every: number };
// paused, next and qty belong to the subscription page (/profile/subscriptions)
export type Pet = { id: string; name: string; species: PetKey; breed: string; age: string; weight: string; sex?: "m" | "f"; photo?: string; book?: Item[]; usual?: string; freq?: number; sub?: boolean; paused?: boolean; next?: string; qty?: number };
export type Parent = { name: string; photo?: string };

// ---- dates (local, no time zones): reminders store a plain yyyy-mm-dd
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const plus = (days: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + days); return ymd(d); };
export const at = (s: string) => new Date(s + "T00:00:00");
export const daysTo = (s: string) => Math.round((at(s).getTime() - at(ymd(new Date())).getTime()) / 864e5);
export const when = (n: number) => (n < 0 ? `Overdue by ${-n} day${n === -1 ? "" : "s"}` : n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : n < 14 ? `Due in ${n} days` : n < 60 ? `Due in ${Math.round(n / 7)} weeks` : `Due in ${Math.round(n / 30)} months`);
export const nice = (s: string) => at(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const REPEAT: [number, string][] = [[0, "Does not repeat"], [30, "Every month"], [90, "Every 3 months"], [180, "Every 6 months"], [365, "Every year"]];
export const defaultBook = (sp: PetKey): Item[] => [
  { id: "b1", name: sp === "dog" ? "Rabies booster" : "Tricat booster", due: plus(21), every: 365 },
  { id: "b2", name: "Deworming", due: plus(49), every: 90 },
  { id: "b3", name: "Tick & flea", due: plus(9), every: 30 },
];

const SAMPLE: Pet[] = [
  { id: "p1", name: "", species: "dog", breed: "Indie", age: "3", weight: "18" },
  { id: "p2", name: "", species: "cat", breed: "Ginger tabby", age: "4", weight: "4.5" },
];
export const PHOTO: Record<PetKey, string> = { dog: "/profile-design/photos/indie-dog-orange.webp", cat: "/profile-design/photos/tabby-cat-navy.webp" };
// no sample names: a pet stays "Your dog" / "Your cat" until the parent names it
const OLD = ["Bruno", "Miso"];
export const nm = (p: Pet) => p.name || (p.species === "dog" ? "Your dog" : "Your cat");
const lo = (p: Pet) => p.name || (p.species === "dog" ? "your dog" : "your cat");
export const sexOf = (p: Pet) => p.sex ?? (p.species === "dog" ? "m" : "f");
// passport number: stable per pet, made from its id
export const kdz = (p: Pet) => { let h = 7; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) % 9000; return "KDZ-" + (1000 + h); };
// pets added here carry their birth time in the id ("p" + Date.now()); the two starter pets count from this month
export const since = (p: Pet) => { const t = +p.id.slice(1); return (t > 1e12 ? new Date(t) : new Date()).toLocaleDateString("en-IN", { month: "short", year: "numeric" }); };
const mrz = (p: Pet) => `P<${kdz(p).replace("-", "")}<<${(p.name || p.species).toUpperCase().replace(/[^A-Z]/g, "")}<<${(p.breed || "").toUpperCase().replace(/[^A-Z]/g, "")}`.padEnd(56, "<").slice(0, 56);
const tagline = (p: Pet) => (p.species === "dog" ? (sexOf(p) === "m" ? "Good boy" : "Good girl") : sexOf(p) === "m" ? "Little king" : "Little queen");
const load = (): Pet[] => {
  try {
    const v = localStorage.getItem("kz-pets");
    const list = v ? (JSON.parse(v) as Pet[]).map((p) => (/^p[12]$/.test(p.id) && OLD.includes(p.name) ? { ...p, name: "" } : p)) : SAMPLE;
    return list.map((p) => (p.book ? p : { ...p, book: defaultBook(p.species) })); // dates are fixed once, so "due in 3 weeks" does not drift
  } catch { return SAMPLE.map((p) => ({ ...p, book: defaultBook(p.species) })); }
};
const save = (p: Pet[]) => { try { localStorage.setItem("kz-pets", JSON.stringify(p)); } catch { /* private mode or full */ } };
export const loadParent = (): Parent => { try { return JSON.parse(localStorage.getItem("kz-parent") ?? "") as Parent; } catch { return { name: "" }; } };
export const saveParent = (p: Parent) => { try { localStorage.setItem("kz-parent", JSON.stringify(p)); } catch { /* ignore */ } };

// a chosen photo, cropped to a square and shrunk, so it fits in localStorage
export const thumb = (f: File) => new Promise<string>((res, rej) => {
  const img = new Image(), u = URL.createObjectURL(f);
  img.onload = () => {
    const s = 360, c = document.createElement("canvas"), m = Math.min(img.width, img.height);
    c.width = c.height = s;
    c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) * 0.3, m, m, 0, 0, s, s);
    URL.revokeObjectURL(u);
    res(c.toDataURL("image/jpeg", 0.82));
  };
  img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("not an image")); };
  img.src = u;
});

