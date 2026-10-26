"use client";
import { useRouter } from "next/navigation";
import { useSite as useNativeSite } from "@/components/profile-design/lib/store";
import type { ShopState } from "./catalog";
export { SiteProvider } from "@/components/profile-design/lib/store";
export type { Profile } from "@/components/profile-design/lib/store";
export const PetName = (me: {name:string;species:string}) => me.name.trim() || (me.species === "dog" ? "Your dog" : "Your cat");

export function useSite() {
  const site = useNativeSite();
  const router = useRouter();
  return { ...site, openShop: (selection?: Partial<ShopState>) => {
    const params = new URLSearchParams();
    if (selection?.pet) params.set("pet", selection.pet === "dog" ? "dogs" : "cats");
    if (selection?.brand) params.set("brand", selection.brand);
    const path = selection?.path ?? [];
    const aisle = path[0] ?? "";
    const category = /fashion|wear/i.test(aisle) ? "fashion" : /treat|chew/i.test(aisle) ? "treats" : /food/i.test(aisle) ? "food" : /groom|health/i.test(aisle) ? "grooming-health" : undefined;
    if (category) params.set("cat", category);
    const stage = selection?.stage === "young" ? (selection.pet === "cat" ? "kitten" : "puppy") : selection?.stage;
    const query = selection?.q || path[1] || stage || (!category ? aisle : "");
    if (query) params.set("q", query);
    router.push("/products" + (params.size ? "?" + params.toString() : ""));
  } };
}
