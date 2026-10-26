import { PRODUCTS, type P } from "./products";
import { NAV, type PetKey } from "./content";
import type { Product } from "@/lib/api";
import { getBrand, getCategory, getCheapestPrice, getInStock, getMrp, getPetTypes } from "@/lib/productFacets";

export type Stage = "young" | "adult" | "senior";
export type ShopState = { pet: PetKey; path: string[]; stage: Stage | null; brand: string | null; q: string | null };

export const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
export const pimg = (url: string, w: 64 | 128 | 256 | 384 | 640 | 828 | 1080) => url;
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

const BRAND_NAME: Record<string, string> = {
  jerhigh: "JerHigh", gnawlers: "Gnawlers", bellotta: "Bellotta", "first-bark": "First Bark", "first-meow": "First Meow",
  "moe-puppy": "Moe Puppy", munchos: "Munchos", orijen: "Orijen",
};
export const brandName = (b: string) => BRAND_NAME[b] ?? b.replace(/-/g, " ");

export const short = (p: P) => {
  let t = p.t.split("|")[0].split("(")[0];
  t = t.replace(new RegExp("^" + brandName(p.b).replace(/[^\w ]/g, "") + "\\s+", "i"), "");
  t = t.replace(/\s*-\s*(\d+)\s*Pack\s*$/i, ", $1 pack").replace(/\s+/g, " ").trim();
  return t || p.t;
};

export const forPet = (p: P, pet: PetKey) => p.pet.includes(pet);
export function matches(p: P, keys: string[]) {
  const hay = (p.c.join("|") + "|" + p.t).toLowerCase();
  return keys.some((k) => hay.includes(k.toLowerCase()));
}
export function stageOf(p: P): Stage {
  const t = (p.t + " " + p.c.join(" ")).toLowerCase();
  if (/puppy|kitten|starter|junior/.test(t)) return "young";
  if (/senior|mature/.test(t)) return "senior";
  return "adult";
}
export const NEED_KEYS: Record<string, string[]> = {
  food: ["Food"],
  treats: ["Treats", "Chews", "Sticks", "Biscuits", "Jerky"],
  fashion: ["Fashion", "Wear", "Kurta", "Frock", "Lehenga", "Shirt"],
  grooming: ["Grooming", "Shampoo", "Wipes", "Tick &", "Nail"],
};
/** A live catalogue product in the card shape. Ids are handles, which is what the cart and wishlist key on. */
export function fromLive(p: Product, { includeOutOfStock = false } = {}): P | null {
  const price = getCheapestPrice(p);
  if (!p.handle || price === null || (!includeOutOfStock && !getInStock(p))) return null;
  return {
    id: p.handle, t: p.title, b: getBrand(p) ?? "", p: price, m: Math.max(getMrp(p) ?? price, price),
    img: p.thumbnail || p.images?.[0]?.url || "", pet: getPetTypes(p).map((t) => (t === "dogs" ? "dog" : "cat")),
    c: [getCategory(p) === "food" ? "Food" : getCategory(p) ?? "", ...(p.categories ?? []).map((c) => c.name)], u: `/product/${p.handle}`,
  };
}

export function pick(pet: PetKey, stage: Stage, need?: string, n = 10, from: P[] = PRODUCTS) {
  let list = from.filter((p) => forPet(p, pet));
  if (need && NEED_KEYS[need]) list = list.filter((p) => matches(p, NEED_KEYS[need]));
  list = [...list].sort((a, b) => Number(stageOf(b) === stage) - Number(stageOf(a) === stage));
  return list.slice(0, n);
}
export type Sort = "pop" | "low" | "high" | "az";
export type Facets = { path: string[]; stage: Stage | null; brands: string[]; min: number | null; max: number | null; text: string };
export const NO_FACETS: Facets = { path: [], stage: null, brands: [], min: null, max: null, text: "" };
export const PRICE_BANDS: { label: string; min: number | null; max: number | null }[] = [
  { label: "Under ₹500", min: null, max: 499 },
  { label: "₹500 to ₹1,000", min: 500, max: 1000 },
  { label: "₹1,000 to ₹2,000", min: 1001, max: 2000 },
  { label: "Over ₹2,000", min: 2001, max: null },
];
const catKeys = (pet: PetKey, path: string[]) => {
  const col = NAV.mega[pet].columns.find((c) => c.title === path[0]);
  return path[1] ? [path[1], ...(col?.alias?.[path[1]] ?? [])] : col ? [col.title, ...(col.match ?? [])] : [];
};
export function filterProducts(pet: PetKey, f: Facets, sort: Sort = "pop", omit?: "path" | "stage" | "brands" | "price"): P[] {
  let list = PRODUCTS.filter((p) => forPet(p, pet));
  if (omit !== "path" && f.path.length) { const k = catKeys(pet, f.path); list = list.filter((p) => matches(p, k)); }
  if (omit !== "stage" && f.stage) list = list.filter((p) => stageOf(p) === f.stage);
  if (omit !== "brands" && f.brands.length) list = list.filter((p) => f.brands.includes(p.b));
  if (omit !== "price") list = list.filter((p) => (f.min == null || p.p >= f.min) && (f.max == null || p.p <= f.max));
  const t = f.text.trim().toLowerCase();
  if (t) { const ws = t.split(/\s+/); list = list.filter((p) => { const h = (p.t + " " + brandName(p.b) + " " + p.c.join(" ")).toLowerCase(); return ws.every((w) => h.includes(w)); }); }
  if (sort === "low") list = [...list].sort((a, b) => a.p - b.p);
  else if (sort === "high") list = [...list].sort((a, b) => b.p - a.p);
  else if (sort === "az") list = [...list].sort((a, b) => short(a).localeCompare(short(b)));
  return list;
}
