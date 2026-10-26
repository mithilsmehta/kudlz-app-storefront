"use client"
import type { ReactNode } from "react"
import AccountLayout from "@/components/account/AccountLayout"
import Spinner from "@/components/Spinner"
import { useRequireAuth } from "@/lib/useRequireAuth"

const descriptions: Record<string, string> = {
  "My Orders": "Happy deliveries, on their way. Track, return, or revisit your pet's favourites.",
  "Subscriptions": "Their favourites, right on time. Manage deliveries around your pet's routine.",
  "My Pets": "Every little detail that makes them, them. Keep your pet's profile up to date.",
  "Wallet": "A little extra for their next favourite thing. Your credit, top-ups, and transactions.",
  "KUDLZ Points": "Little rewards for all that love. See your points and what they can do.",
  "My Addresses": "Where the happy deliveries happen. Keep your favourite places close.",
  "Account Settings": "The details behind every delivery. Make yourself at home.",
  "Privacy & Security": "Your account, in safe hands. Manage your preferences and personal information.",
}
export default function AccountSubPage({ title, children }: { title: string; children: ReactNode }) {
  const { user, isReady } = useRequireAuth()
  const displayName = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : undefined
  return (
    <AccountLayout name={displayName} email={user?.email}>
      <header className="account-page-head">
        <span className="tag">Your little corner</span>
        <h1>{title === "My Orders" ? "Orders" : title === "My Addresses" ? "Addresses" : title}<span>.</span></h1>
        {descriptions[title] && <p>{descriptions[title]}</p>}
      </header>
      {isReady ? children : <div className="account-loading" role="status"><Spinner className="h-7 w-7 text-[#ff7b00]" label={"Loading " + title.toLowerCase()} /><p>Getting your little corner ready...</p></div>}
    </AccountLayout>
  )
}
