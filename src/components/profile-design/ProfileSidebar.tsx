"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { useWishlist } from "@/context/WishlistContext"
import { getLoyaltySummary } from "@/lib/api"
// The /profile overview's icon set, so every icon matches it; its Material Symbols glyphs are drawn with
// the overview's font ("KUDLZ ZIP Symbols", see profile-sections.css), which has Settings and Support.
import { Icon } from "@/components/ui"
import { useSite } from "./lib/store"
import { thumb } from "./profile-editing"

type Parent = { name: string; photo?: string }
const readParent = (key: string): Parent => {
  try { return JSON.parse(localStorage.getItem(key) || "{}") as Parent }
  catch { return { name: "" } }
}
const saveParent = (key: string, parent: Parent) => {
  try { localStorage.setItem(key, JSON.stringify(parent)) } catch { /* Storage may be disabled. */ }
}

type Key = "account" | "orders" | "wishlist" | "wallet" | "points" | "pets" | "reminders" | "addresses" | "settings" | "support"

/**
 * The /profile overview's menu (components/account/Account.tsx NAV), plus Orders, Wishlist, Wallet and
 * KUDLZ Points: My Account shows those four as cards, so only the other pages list them here.
 */
const NAV: [Key, string, string, string, string][] = [
  ["account", "/profile", "user", "My Account", "Your day, pets and details"],
  ["orders", "/orders", "box", "My Orders", "Track, return or reorder"],
  ["wishlist", "/wishlist", "heart", "Wishlist", "Saved for later"],
  ["wallet", "/profile/wallet", "wallet", "Wallet", "Credit for your next order"],
  ["points", "/profile/points", "coins", "KUDLZ Points", "Earn on every order"],
  ["pets", "/profile/pets", "paw", "My Pets", "Profiles and their usual food"],
  ["reminders", "/profile/reminders", "bell", "Reminders", "Vaccines, deworming, vet visits"],
  ["addresses", "/addresses", "pin", "Addresses", "Where deliveries go"],
  ["settings", "/account-settings", "settings", "Account Settings", "Name, sign-in and privacy"],
  ["support", "/support", "support", "Customer Support", "A helping hand when you need one"],
]

/** Which menu item a page sits under. Subscriptions has no item of its own, so it lights up My Account; sign-in pages light up Settings. */
const keyFor = (path: string): Key => {
  if (path === "/orders" || path.startsWith("/order/")) return "orders"
  if (path === "/wishlist") return "wishlist"
  if (path === "/profile/wallet") return "wallet"
  if (path === "/profile/points") return "points"
  if (path.startsWith("/profile/pets")) return "pets"
  if (path.startsWith("/profile/reminders")) return "reminders"
  if (path === "/addresses") return "addresses"
  if (["/account-settings", "/privacy-security", "/change-password", "/change-phone", "/change-email"].includes(path)) return "settings"
  if (path === "/support") return "support"
  return "account"
}

/**
 * The account sidebar for every account page other than /profile, drawn exactly as the /profile overview
 * draws its own (Account.tsx AccountShell): the line above the columns, the photo and email card, Saved /
 * In bag / Points, and the menu; on phones the menu becomes the same row of pills. Render it as the first
 * child of a `.pf.ac` grid. Plain links, as on /profile: that page runs in a different design frame.
 */
export default function ProfileSidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const { count: savedCount } = useWishlist()
  const { cart, toast } = useSite()
  const [parent, setParent] = useState<Parent>({ name: "" })
  const [points, setPoints] = useState<number | null>(null)
  const storageKey = user ? `kz-parent-${user.id}` : "kz-parent"
  const full = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : parent.name?.trim() || ""
  const initials = full.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")
  const bag = Object.values(cart).reduce((total, quantity) => total + quantity, 0)
  const page = keyFor(pathname)

  useEffect(() => { setParent(readParent(storageKey)) }, [storageKey])
  useEffect(() => {
    let live = true
    setPoints(null)
    if (user) void getLoyaltySummary().then((loyalty) => { if (live) setPoints(loyalty?.balance ?? null) })
    return () => { live = false }
  }, [user?.id])

  const changePhoto = async (file?: File) => {
    if (!file) return
    try {
      const next = { ...parent, photo: await thumb(file) }
      setParent(next); saveParent(storageKey, next); toast("Photo changed.")
    } catch { toast("That file is not a picture we can read. Try a JPG or PNG.") }
  }
  const cur = (k: Key) => (k === page ? "page" : undefined)
  const nav = page === "account" ? NAV.filter(([k]) => !["orders", "wishlist", "wallet", "points"].includes(k)) : NAV
  const mini: [string, number, string][] = [["Saved", savedCount, "/wishlist"], ["In bag", bag, "/cart"], ["Points", points ?? 0, "/profile/points"]]

  return (
    <>
      <div className="ac-top"><p>Your pets, your orders, and all the little things in between.</p><Link className="link" href="/">Back to the shop <Icon name="arrow" /></Link></div>
      <aside className="pf-side ac-side" data-profile-sidebar>
        <div className="ac-me sq">
          <label className="ac-av" title="Change your photo">
            {parent.photo ? <img src={parent.photo} alt="Your photo" width={44} height={44} /> : initials ? <b>{initials}</b> : <Icon name="user" />}
            <input className="sr" type="file" accept="image/png, image/jpeg, image/webp" aria-label="Change your photo" onChange={(e) => { void changePhoto(e.target.files?.[0]); e.target.value = "" }} />
          </label>
          <span><b>{full || "Pet parent"}</b><small>{user?.email || "Saved on this device"}</small></span>
        </div>
        <div className="ac-mini sq">{mini.map(([label, n, href]) => <a key={label} href={href}><b>{n.toLocaleString("en-IN")}</b><small>{label}</small></a>)}</div>
        <nav className="ac-nav sq" aria-label="My account">
          {nav.map(([k, href, ic, label, sub]) => <a key={k} href={href} aria-current={cur(k)}><Icon name={ic} /><span><b>{label}</b><small>{sub}</small></span></a>)}
        </nav>
        {user ? <button type="button" className="btn navy ac-out" onClick={() => void logout()}><Icon name="logout" />Log out</button> : null}
      </aside>
      <nav className="ac-tabs" aria-label="My account">
        <div>{nav.map(([k, href, ic, label]) => <a key={k} href={href} aria-current={cur(k)}><Icon name={ic} />{label}</a>)}</div>
      </nav>
    </>
  )
}
