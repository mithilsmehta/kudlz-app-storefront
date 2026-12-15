"use client"
import { useEffect, useState } from "react"
import { realEmail } from "@/lib/placeholderEmail"
import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import { getCustomerOrders, getLoyaltySummary, getWalletSummary } from "@/lib/api"
import { getStatusDisplay } from "@/lib/orderStatus"
import { formatOrderReference } from "@/lib/order-reference"
import type { Pet } from "./ProfileData"

export function useAccountData() {
  const { user, logout } = useAuth()
  const { pets: savedPets, activePet, setActivePetId } = useActivePet()
  const [records, setRecords] = useState<{ owner: string; orders: Awaited<ReturnType<typeof getCustomerOrders>>; wallet: number | null; points: number | null } | null>(null)
  useEffect(() => {
    let live = true
    setRecords(null)
    if (user) void Promise.all([getCustomerOrders(), getWalletSummary(), getLoyaltySummary()]).then(([orders, wallet, points]) => {
      if (live) setRecords({ owner: user.id, orders, wallet: wallet?.balance ?? null, points: points?.balance ?? null })
    }).catch(() => { /* Keep unavailable balances distinct from zero. */ })
    return () => { live = false }
  }, [user?.id])
  const current = records?.owner === user?.id ? records : null
  const details = user ? { first: user.first_name ?? "", last: user.last_name ?? "", email: realEmail(user.email), phone: user.phone ?? "", since: user.created_at } : null
  const pets: Pet[] = savedPets.filter(p => p.type === "dog" || p.type === "cat").map(p => ({ id: p.id, name: p.name, species: p.type as "dog" | "cat", breed: p.breed ?? "", age: p.birthday ? String(Math.max(0, (Date.now() - new Date(p.birthday).getTime()) / 31557600000)) : "", weight: "", photo: p.avatar_url ?? undefined }))
  const orders = (current?.orders ?? []).map(o => ({ id: o.id, no: formatOrderReference(o), at: o.created_at, status: getStatusDisplay(o).label.toLowerCase(), total: o.total, items: (o.items ?? []).map(item => ({ id: item.product_handle || item.product_id || item.id, thumbnail: item.thumbnail })) }))
  return { user, logout, details, pets, orders, activeId: activePet?.id, setActivePetId, wallet: current?.wallet ?? null, points: current?.points ?? null }
}
