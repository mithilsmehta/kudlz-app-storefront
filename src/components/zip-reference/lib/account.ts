"use client";
// The account area's records: orders, addresses, wallet, points, support tickets and personal details.
// Until sign in opens they live in this browser (localStorage, "kz-" keys), like the bag and the pets.
// Every page that reads a record re-reads it when another one writes it, so two open tabs stay in step.
import { useCallback, useEffect, useState } from "react";

export type OrderStatus = "processing" | "shipped" | "delivered" | "canceled";
export type Order = { no: string; at: string; items: { id: string; n: number; p: number }[]; total: number; name: string; phone: string; addr: string; pin: string; pay: "upi" | "cod"; status: OrderStatus };
export type Address = { id: string; label: "Home" | "Work" | "Other"; name: string; phone: string; line1: string; line2: string; landmark: string; city: string; state: string; pin: string; def?: boolean };
export type WalletTx = { id: string; at: string; kind: "added" | "spent" | "refund" | "referral" | "adjustment"; amount: number; note: string };
export type PointsTx = { id: string; at: string; kind: "earned" | "used" | "reversed"; points: number; note: string };
export type Msg = { from: "you" | "support"; at: string; text: string };
export type Ticket = { id: string; at: string; subject: string; type: string; order: string; status: "open" | "waiting" | "resolved"; msgs: Msg[] };
export type Details = { first: string; last: string; email: string; phone: string; since: string };

const EVT = "kz-account";
const get = <T,>(key: string, d: T): T => { try { const v = localStorage.getItem("kz-" + key); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const put = (key: string, v: unknown) => { try { localStorage.setItem("kz-" + key, JSON.stringify(v)); } catch { /* private mode or full */ } dispatchEvent(new CustomEvent(EVT, { detail: key })); };

// A record kept in localStorage. The first render uses the fallback (the server has no storage), then the stored value.
export function useStored<T>(key: string, fallback: T): [T, (next: T | ((old: T) => T)) => void, boolean] {
  const [v, setV] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const read = () => setV(get(key, fallback));
    read(); setReady(true);
    const on = (e: Event) => { if ((e as CustomEvent).detail === key) read(); };
    const other = (e: StorageEvent) => { if (e.key === "kz-" + key) read(); };
    addEventListener(EVT, on); addEventListener("storage", other);
    return () => { removeEventListener(EVT, on); removeEventListener("storage", other); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback((next: T | ((old: T) => T)) => {
    const val = typeof next === "function" ? (next as (o: T) => T)(get(key, fallback)) : next;
    put(key, val);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [v, set, ready];
}

export const uid = (p: string) => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const today = () => new Date().toISOString();
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const POINT_RATE = 100; // 1 point for every ₹100 spent

// Checkout calls this: the order is kept, its points are earned, and the first address is saved for next time.
export function recordOrder(o: Omit<Order, "at" | "status">) {
  const at = today();
  put("orders", [{ ...o, at, status: "processing" }, ...get<Order[]>("orders", [])]);
  const pts = Math.floor(o.total / POINT_RATE);
  if (pts) put("points", [{ id: uid("pt"), at, kind: "earned", points: pts, note: `Earned on order ${o.no}` }, ...get<PointsTx[]>("points", [])]);
  const book = get<Address[]>("addresses", []);
  if (!book.length) put("addresses", [{ id: uid("ad"), label: "Home", name: o.name, phone: o.phone, line1: o.addr, line2: "", landmark: "", city: "", state: "", pin: o.pin, def: true }]);
  const d = get<Details | null>("details", null);
  if (!d) put("details", { first: o.name.split(" ")[0] ?? "", last: o.name.split(" ").slice(1).join(" "), email: "", phone: o.phone, since: at });
}

// Clears everything the site keeps in this browser (the "delete my account" of a device-only account).
export function clearDevice() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("kz-")).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* ignore */ }
}
