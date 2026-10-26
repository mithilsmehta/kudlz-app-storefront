"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { useWishlist } from "@/context/WishlistContext"
import { getLoyaltySummary, getWalletSummary } from "@/lib/api"
import { useSite } from "./lib/store"
import { Inline, thumb } from "./profile-editing"
import { Icon } from "./ui"

type Parent = { name: string; photo?: string }
const readParent = (key: string): Parent => {
  try { return JSON.parse(localStorage.getItem(key) || "{}") as Parent }
  catch { return { name: "" } }
}
const saveParent = (key: string, parent: Parent) => {
  try { localStorage.setItem(key, JSON.stringify(parent)) } catch { /* Storage may be disabled. */ }
}

const MENU = [
  { icon: "user", label: "My Account", description: "Your pets, orders and details", href: "/profile" },
  { icon: "bag", label: "My orders", description: "Track, return or reorder", href: "/orders" },
  { icon: "heart", label: "Wishlist", description: "Saved for later", href: "/wishlist" },
  { icon: "refresh", label: "Subscriptions", description: "Food that arrives on its own", href: "/profile/subscriptions" },
  { icon: "wallet", label: "Wallet", description: "Credit for your next order", href: "/profile/wallet" },
  { icon: "star", label: "KUDLZ Points", description: "Earn on every order", href: "/profile/points" },
  { icon: "pin", label: "Addresses", description: "", href: "/addresses" },
  { icon: "bell", label: "Reminders", description: "Vaccines, deworming, food running out", href: "/profile/reminders" },
  { icon: "dog", label: "My pets", description: "Their profiles and preferences", href: "/profile/pets" },
  { icon: "settings", label: "Account Settings", description: "Name, sign-in and privacy", href: "/account-settings" },
  { icon: "chat", label: "Customer support", description: "A helping hand when you need one", href: "/support" },
]

/** One sidebar implementation for every account page, including the overview. */
export default function ProfileSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout, updateProfile } = useAuth()
  const { count: savedCount } = useWishlist()
  const { cart, pin, toast, setCartOpen, setWishOpen } = useSite()
  const [parent, setParent] = useState<Parent>({ name: "" })
  const [points, setPoints] = useState<number | null>(null)
  const [credit, setCredit] = useState<number | null>(null)
  const storageKey = user ? `kz-parent-${user.id}` : "kz-parent"
  const name = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : parent.name?.trim() || ""
  const bag = Object.values(cart).reduce((total, quantity) => total + quantity, 0)

  useEffect(() => { setParent(readParent(storageKey)) }, [storageKey])
  useEffect(() => {
    let live = true
    setPoints(null); setCredit(null)
    if (user) void Promise.all([getLoyaltySummary(), getWalletSummary()]).then(([loyalty, wallet]) => {
      if (live) { setPoints(loyalty?.balance ?? null); setCredit(wallet?.balance ?? null) }
    })
    return () => { live = false }
  }, [user?.id])

  const changeName = async (value: string) => {
    const cleaned = value.replace(/[<>]/g, "").trim().replace(/\s+/g, " ")
    if (!cleaned) { toast("Please enter your name."); return }
    try {
      if (user) {
        const [first_name, ...last] = cleaned.split(" ")
        await updateProfile({ first_name, last_name: last.join(" ") })
      } else {
        const next = { ...parent, name: cleaned }
        setParent(next); saveParent(storageKey, next)
      }
      toast("Your name is updated across your account.")
    } catch { toast("Could not save your name. Please try again.") }
  }
  const changePhoto = async (file?: File) => {
    if (!file) return
    try {
      const next = { ...parent, photo: await thumb(file) }
      setParent(next); saveParent(storageKey, next); toast("Photo changed.")
    } catch { toast("Try a JPG or PNG photo.") }
  }
  const navigate = (href: string) => {
    router.push(href)
  }
  const isActive = (href: string) => pathname === href ||
    (href === "/orders" && pathname.startsWith("/order/"))

  return (
    <aside className="pf-side" data-profile-sidebar>
      <div className="pf-me sq">
        <label className="pf-av" title="Change your photo">
          {parent.photo ? <img src={parent.photo} alt="Your photo" /> : <Icon name="user" />}
          <i aria-hidden="true"><Icon name="camera" /></i>
          <input className="sr" type="file" accept="image/*" aria-label="Change your photo" onChange={event => { void changePhoto(event.target.files?.[0]); event.target.value = "" }} />
        </label>
        <div>
          <h2>Hey, <Inline value={name} label="your name" placeholder="pet parent" max={80} onSave={value => { void changeName(value) }}>{name || "pet parent"}</Inline></h2>
          <p className="muted">{user ? user.email : "Sign in with your phone to keep your pets and orders on every device."}</p>
          <button className="btn navy sm" onClick={() => router.push(user ? "/account-settings" : "/login")}>{user ? "Account settings" : "Sign in with OTP"}</button>
        </div>
      </div>
      <div className="pf-stats">
        <button className="pf-stat sq" onClick={() => setWishOpen(true)} aria-label={`Saved items: ${savedCount}. Open`}><b>{savedCount}</b><small>Saved</small></button>
        <button className="pf-stat sq" onClick={() => setCartOpen(true)} aria-label={`Items in bag: ${bag}. Open`}><b>{bag}</b><small>In bag</small></button>
        <button className="pf-stat sq" onClick={() => router.push("/profile/points")} aria-label="Open KUDLZ Points"><b>{points ?? (user ? "\u2014" : 0)}</b><small>Points</small></button>
      </div>
      <nav className="pf-list sq" aria-label="My account">
        {MENU.map(item => <div className="pf-li" key={item.href}>
          <button type="button" aria-current={isActive(item.href) ? "page" : undefined} onClick={() => navigate(item.href)}>
            <span className="pf-ic"><Icon name={item.icon} /></span>
            <span><b>{item.label}</b><small>{item.href === "/addresses" ? `Delivering to ${pin}` : item.href === "/profile/wallet" ? `${points ?? 0} points \u00b7 \u20b9${credit ?? 0} credit` : item.description}</small></span>
            <Icon name="chev" className="ico chev" />
          </button>
        </div>)}
      </nav>
      <button className="btn white pf-out" onClick={() => { if (user) void logout(); else router.push("/login") }}><Icon name="logout" />{user ? "Sign out" : "Sign in"}</button>
    </aside>
  )
}
