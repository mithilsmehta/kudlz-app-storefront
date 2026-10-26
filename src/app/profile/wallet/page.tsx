"use client"

/**
 * ============================================================
 * KUDLZ WALLET
 * ============================================================
 *
 * The wallet panel, on its own route. Unchanged component — it already owns its
 * balance, its transaction history and the top-up sheet; this page is the frame
 * around it.
 *
 * `onSummary` is deliberately NOT passed. It exists so the account overview's
 * stat tile and the panel below it read one fetch and cannot disagree; with the
 * panel on its own page there is no tile beside it to keep in step, and
 * /profile now reads its own summary for the tile.
 */

import { useEffect, useState } from "react"

import AccountSubPage from "@/components/account/AccountSubPage"
import Referrals from "@/components/Referrals"
import Wallet from "@/components/Wallet"
import { REFERRALS_ENABLED } from "@/lib/features"

import { useAuth } from "@/context/AuthContext"

export default function WalletPage() {
  const { user } = useAuth()
  /* Bumped when a code is applied, so the wallet refetches its new balance and statement. */
  const [walletKey, setWalletKey] = useState(0)
  const [code, setCode] = useState("")
  useEffect(() => {
    setCode(new URLSearchParams(window.location.search).get("code")?.slice(0, 64) || "")
  }, [])

  const displayName =
    user && (user.first_name || user.last_name)
      ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
      : undefined

  return (
    <AccountSubPage title="Wallet">
      <Wallet key={walletKey} signedIn customerName={displayName} customerEmail={user?.email} />
      {/* Refer & Earn: phase 2 (lib/features.ts). */}
      {REFERRALS_ENABLED && user && <Referrals key={user.id} initialCode={code} onCredited={() => setWalletKey((k) => k + 1)} />}
    </AccountSubPage>
  )
}
