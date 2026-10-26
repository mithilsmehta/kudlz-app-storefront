"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useActivePet } from "@/context/ActivePetContext";
import { getProductByHandle, getProductsByIds, isVariantAvailable } from "@/lib/api";
import type { PetKey } from "./content";
import { type ShopState, type Stage } from "./catalog";

export type Profile = { species: PetKey; name: string; stage: Stage; need: string; set: boolean };
const DEFAULT: Profile = { species: "dog", name: "", stage: "adult", need: "food", set: false };

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem("kz-" + k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem("kz-" + k, JSON.stringify(v)); } catch {  } };

type Ctx = {
  me: Profile;
  setMe: (p: Partial<Profile>) => void;
  cart: Record<string, number>;
  wish: string[];
  add: (id: string, from?: Element | null) => void;
  remove: (id: string) => void;
  dec: (id: string) => void;
  clearCart: () => void;
  toggleWish: (id: string) => void;
  cartOpen: boolean;
  setCartOpen: (o: boolean) => void;
  wishOpen: boolean;
  setWishOpen: (o: boolean) => void;
  pin: string;
  setPin: (p: string) => void;
  shop: ShopState & { n: number };
  openShop: (s?: Partial<ShopState>) => void;
  setShop: (s: Partial<ShopState>) => void;
  toastMsg: string;
  toast: (m: string) => void;
  vision: string;
  setVision: (v: string) => void;
  faqFocus: string | null;
  focusFaq: (q: string | null) => void;
  ready: boolean;
  setReady: (r: boolean) => void;
  fine: boolean;
  reduce: boolean;
};
const SiteCtx = createContext<Ctx | null>(null);
export const useSite = () => useContext(SiteCtx)!;

export function SiteProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const nativeCart = useCart();
  const nativeWish = useWishlist();
  const { activePet } = useActivePet();
  const [wishHandles, setWishHandles] = useState<string[]>([]);
  useEffect(() => { let live = true; if (!nativeWish.order.length) { setWishHandles([]); return; } void getProductsByIds(nativeWish.order).then(items => { if (live) setWishHandles(items.map(p => p.handle || p.id)); }); return () => { live = false; }; }, [nativeWish.order]);
  const [me, setMeState] = useState<Profile>(DEFAULT);
  const [pin, setPinState] = useState("560001");
  const [shop, setShopState] = useState<ShopState & { n: number }>({ pet: "dog", path: [], stage: null, brand: null, q: null, n: 0 });
  const [toastMsg, setToastMsg] = useState("");
  const [vision, setVisionState] = useState("parent");
  const [faqFocus, focusFaq] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [fine, setFine] = useState(true);
  const [reduce, setReduce] = useState(false);
  const toastT = useRef(0);

  useEffect(() => {
    const p = read("profile", DEFAULT);
    if (p.name === "Bruno" || p.name === "Miso") p.name = "";
    setMeState(p);
    setShopState((s) => ({ ...s, pet: p.species }));
    try { const r = sessionStorage.getItem("kz-shop-req"); if (r) { sessionStorage.removeItem("kz-shop-req"); const q = JSON.parse(r) as Partial<ShopState>; setShopState((s) => ({ pet: q.pet ?? s.pet, path: q.path ?? [], stage: q.stage ?? null, brand: q.brand ?? null, q: q.q ?? null, n: s.n + 1 })); } } catch {  }
    setPinState(read("pin", "560001"));
    setFine(matchMedia("(hover: hover) and (pointer: fine)").matches);
    setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches);
    try { const v = sessionStorage.getItem("kz-vision"); if (v) setVisionState(v); } catch {  }
  }, []);

  const setMe = useCallback((p: Partial<Profile>) => setMeState((m) => { const n = { ...m, ...p }; write("profile", n); return n; }), []);
  useEffect(() => {
    if (activePet?.type === "dog" || activePet?.type === "cat") {
      setMe({ name: activePet.name, species: activePet.type, set: true });
    }
  }, [activePet?.id, activePet?.name, activePet?.type, setMe]);
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(""), 2600);
  }, []);
  const setPin = useCallback((p: string) => { setPinState(p); write("pin", p); }, []);
  const setShop = useCallback((s: Partial<ShopState>) => setShopState((cur) => ({ ...cur, ...s })), []);
  const setVision = useCallback((v: string) => {
    setVisionState(v);
    try { sessionStorage.setItem("kz-vision", v); } catch {  }
  }, []);
  useEffect(() => { document.documentElement.dataset.vision = vision; return () => { delete document.documentElement.dataset.vision; }; }, [vision]);

  // Share the storefront's real cart and saved list; the ZIP's demo store is not checkout state.
  const liveCart: Record<string, number> = {};
  for (const item of nativeCart.cart?.items ?? []) {
    const key = item.product_handle || item.product_id || item.id;
    liveCart[key] = (liveCart[key] || 0) + item.quantity;
  }
  const addLive = async (id: string) => {
    try {
      const product = await getProductByHandle(id);
      const variant = product?.variants?.find(isVariantAvailable);
      if (!product || !variant) { toast("This item is unavailable right now."); return; }
      await nativeCart.addToCart(variant.id, 1, product.id);
      toast("Added to bag.");
    } catch { toast("Could not add this item. Please try again."); }
  };
  const toggleLiveWish = async (id: string) => {
    const product = await getProductByHandle(id);
    if (product) nativeWish.toggle(product.id);
    else toast("This item is unavailable right now.");
  };
  const value: Ctx = { me, setMe, cart: liveCart, wish: wishHandles,
    add: (id) => { void addLive(id); },
    remove: () => router.push("/cart"), dec: () => router.push("/cart"),
    clearCart: () => router.push("/cart"), toggleWish: (id) => { void toggleLiveWish(id); },
    cartOpen: false, setCartOpen: (open) => { if (open) router.push("/cart"); },
    wishOpen: false, setWishOpen: (open) => { if (open) router.push("/wishlist"); },
    pin, setPin, shop, openShop: (s) => {
      const params = new URLSearchParams();
      if (s?.q) params.set("q", s.q);
      if (s?.pet) params.set("pet", s.pet);
      router.push("/products" + (params.size ? "?" + params.toString() : ""));
    }, setShop, toastMsg, toast, vision, setVision, faqFocus, focusFaq, ready, setReady, fine, reduce };
  return <SiteCtx.Provider value={value}>{children}</SiteCtx.Provider>;
}

export const petName = (me: Profile) => me.name.trim() || (me.species === "dog" ? "your dog" : "your cat");
export const PetName = (me: Profile) => me.name.trim() || (me.species === "dog" ? "Your dog" : "Your cat");
