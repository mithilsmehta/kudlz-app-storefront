"use client"

import { useEffect, useState } from "react"
import { getLoyaltySummary, getWalletSummary } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import { useWishlist } from "@/context/WishlistContext"
import { formatCurrency } from "@/lib/currency"
import { Icon } from "./ui"
import "./profile-updates.css"

type Slot = "morning" | "noon" | "evening" | "night"
const SLOTS: [Slot, string][] = [["morning", "Morning"], ["noon", "Noon"], ["evening", "Evening"], ["night", "Night"]]
const HI = { morning: "Good morning", noon: "Good afternoon", evening: "Good evening", night: "Good night" }

export default function ProfileDay({ orders }: { orders: number | null }) {
  const { user } = useAuth()
  const { activePet } = useActivePet()
  const { count } = useWishlist()
  const [slot, setSlot] = useState<Slot>("noon")
  const [now, setNow] = useState<{ slot: Slot; date: string } | null>(null)
  const [balances, setBalances] = useState<{ points: number | null; wallet: number | null }>({ points: null, wallet: null })
  useEffect(() => {
    const d = new Date(), hour = d.getHours()
    const current = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "noon" : hour >= 17 && hour < 21 ? "evening" : "night"
    setSlot(current)
    setNow({ slot: current, date: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) })
  }, [])
  useEffect(() => {
    let live = true
    setBalances({ points: null, wallet: null })
    if (user) void Promise.all([getLoyaltySummary(), getWalletSummary()]).then(([points, wallet]) => {
      if (live) setBalances({ points: points?.balance ?? null, wallet: wallet?.balance ?? null })
    })
    return () => { live = false }
  }, [user?.id])
  const cat = activePet?.type === "cat"
  const pet = activePet?.name || (cat ? "your cat" : "your dog")
  const tips = {
    morning: `A fresh bowl of water and a little time together. A gentle start for ${pet}.`,
    noon: `Midday heat: keep ${pet}'s water bowl full and their favourite corner cool.`,
    evening: cat ? `Play time. Make room for ${pet}'s favourite toy.` : "Golden hour is walk hour. A slow sniff-about counts too.",
    night: `Lights low, bowl washed. A quiet night for ${pet}.`,
  }
  const stats = [
    { label: "Orders", icon: "bag", value: user ? orders ?? "—" : "—", href: "/orders" },
    { label: "Saved items", icon: "heart", value: count, href: "/wishlist" },
    { label: "Wallet balance", icon: "wallet", value: balances.wallet === null ? "—" : formatCurrency(balances.wallet, "inr"), href: "/profile/wallet", tone: "warm" },
    { label: "Loyalty points", icon: "star", value: balances.points?.toLocaleString("en-IN") ?? "—", href: "/profile/points", tone: "cool" },
  ]
  return <>
    <header className="ac-hero sq" data-t={slot} data-pet={cat ? "cat" : "dog"}>
      <div className="ac-hero-copy"><p className="ps-kick">{now?.date ?? "Your everyday companion"}</p><h1 id="pf-overview">{HI[slot]}{user?.first_name ? `, ${user.first_name}` : ""}</h1><p className="ac-tip" key={slot}>{tips[slot]}</p><div className="ac-day" role="group" aria-label="Your day">{SLOTS.map(([value, label]) => <button key={value} type="button" aria-pressed={slot === value} onClick={() => setSlot(value)}>{label}{now?.slot === value && <i className="ac-now" aria-label="Now" />}</button>)}</div></div>
      <div className="ac-sky" aria-hidden="true"><span className="ac-sun" /><img className="ac-hp" src={`/profile-design/pets/${cat ? "cat" : "dog"}-sit.webp`} alt="" /></div>
    </header>
    <div className="ac-stats four">{stats.map(stat => <a key={stat.label} className={`ac-stat sq ${stat.tone ?? ""}`} href={stat.href}><span className="ac-stat-ic"><Icon name={stat.icon} /></span><Icon name="arrow" className="ico ac-go" /><small>{stat.label}</small><b>{stat.value}</b></a>)}</div>
  </>
}
