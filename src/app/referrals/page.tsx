"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { REFERRALS_ENABLED } from "@/lib/features"

/* Phase 2 (lib/features.ts): the page goes home; kept as it is for then. */
export default function ReferralsRoute() {
  const router = useRouter()
  useEffect(() => {
    if (!REFERRALS_ENABLED) router.replace("/")
  }, [router])
  if (!REFERRALS_ENABLED) return null
  return <ReferralsPage />
}

function ReferralsPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [code, setCode] = useState("")
  useEffect(() => { setCode(new URLSearchParams(window.location.search).get("code")?.slice(0, 64) || "") }, [])
  /* Refer & Earn lives in the wallet; a signed-in customer arriving from an invite link continues there. */
  useEffect(() => {
    if (user) router.replace(`/profile/wallet${code ? `?code=${encodeURIComponent(code)}` : ""}`)
  }, [user, code, router])
  const next = encodeURIComponent(`/referrals${code ? `?code=${encodeURIComponent(code)}` : ""}`)

  return <main className="mx-auto max-w-2xl px-4 py-8">
    <Link href="/profile" className="text-sm font-semibold text-kudlz-primary">Back to account</Link>
    <h1 className="my-5 text-3xl font-bold text-kudlz-ink">Friends make it better</h1>
    {isLoading ? <p role="status">Loading...</p> : user ? <p role="status">Opening your wallet...</p> :
      <div className="rounded-2xl border border-kudlz-border bg-white p-5">
        <p>{code ? `Your friend invited you with code ${code}.` : "Invite friends and earn wallet rewards."} Sign in or create an account to apply a code.</p>
        <div className="mt-4 flex gap-4">
          <Link href={`/login?next=${next}`} className="font-bold text-kudlz-primary">Sign in</Link>
          <Link href={`/register?next=${next}`} className="font-bold text-kudlz-primary">Create account</Link>
          <Link href="/" className="font-bold text-kudlz-primary">Continue shopping</Link>
        </div>
      </div>}
  </main>
}
