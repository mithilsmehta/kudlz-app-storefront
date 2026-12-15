"use client"

/**
 * "Refer & Earn", shown inside the wallet page.
 *
 * Rewards are ordinary wallet credit, so there is no balance here: the amount a
 * customer holds is the wallet's, and every reward lands on its statement. This
 * panel only covers what the wallet cannot — the code to share, who has joined
 * and whether their reward has been paid.
 *
 * Reward amounts and the minimum order come from /store/referrals/code (the
 * backend's own rules), never from literals here. History is the referrer's own
 * and carries no detail about the friend.
 */

import { useEffect, useState, type FormEvent } from "react"
import { Check, Copy, Users } from "@/components/icons"
import {
  getReferralCode,
  getReferralHistory,
  redeemReferralCode,
  type ReferralCode,
  type ReferralHistory,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"

const STATUS_LABEL: Record<ReferralHistory["referrals"][number]["status"], string> = {
  pending: "Joined · reward after their first delivered order",
  completed: "Reward credited",
  reversed: "Reward reversed · order was returned",
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

export default function Referrals({
  initialCode = "",
  onCredited,
}: {
  initialCode?: string
  onCredited?: () => void | Promise<void>
}) {
  const [details, setDetails] = useState<ReferralCode | null>(null)
  const [history, setHistory] = useState<ReferralHistory | null>(null)
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => setCode(initialCode), [initialCode])

  useEffect(() => {
    let live = true
    setError("")
    Promise.all([getReferralCode(), getReferralHistory()])
      .then(([next, entries]) => {
        if (!live) return
        setDetails(next)
        setHistory(entries)
      })
      .catch((e) => {
        if (live) setError(e instanceof Error ? e.message : "Could not load referrals.")
      })
    return () => {
      live = false
    }
  }, [attempt])

  /* Switched off in Medusa Admin: the section simply is not offered. */
  if (details?.enabled === false) return null

  const link = details ? `${window.location.origin}/r/${encodeURIComponent(details.code)}` : ""

  async function copy(text: string, done: string) {
    setError("")
    try {
      await navigator.clipboard.writeText(text)
      setMessage(done)
    } catch {
      setError(`Could not copy automatically. Copy this instead: ${text}`)
    }
  }

  async function share() {
    if (!details) return
    if (!navigator.share) return copy(link, "Referral link copied.")
    try {
      await navigator.share({
        title: "Join me on KUDLZ",
        text: `Use my code ${details.code} to get wallet credit on KUDLZ.`,
        url: link,
      })
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return
      await copy(link, "Referral link copied.")
    }
  }

  async function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !code.trim()) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const result = await redeemReferralCode(code.trim())
      setMessage(
        result.already_credited
          ? "This referral reward is already in your wallet."
          : `${formatCurrency(result.credited, "inr")} added to your wallet.`,
      )
      setCode("")
      await onCredited?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply your referral code.")
    } finally {
      setBusy(false)
    }
  }

  const referrals = history?.referrals ?? []
  const successful = referrals.filter((r) => r.status === "completed").length

  return (
    <section aria-labelledby="refer-earn" className="mt-4 overflow-hidden rounded-[14px] border border-kudlz-border bg-white">
      <div className="border-b border-kudlz-divider p-4">
        <h2 id="refer-earn" className="flex items-center gap-2 text-[16px] font-bold text-kudlz-primary">
          <Users className="h-4 w-4" aria-hidden="true" />
          Refer &amp; Earn
        </h2>

        {error && (
          <p role="alert" className="mt-3 text-[14px] text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-3 text-[14px] text-green-700">
            {message}
          </p>
        )}

        {!details ? (
          error ? (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 text-[14px] font-semibold underline">
              Retry
            </button>
          ) : (
            <p role="status" className="mt-3 text-[14px] text-[#8283ae]">
              Loading referrals...
            </p>
          )
        ) : (
          <>
            <p className="mt-2 text-[14px] leading-5 text-[#4f518d]">
              Your friend gets {formatCurrency(details.referee_points, "inr")} in wallet credit when they apply your
              code. You get {formatCurrency(details.referrer_points, "inr")} once their first order of{" "}
              {formatCurrency(details.minimum_order, "inr")} or more is delivered.
            </p>

            <div className="mt-4 rounded-xl bg-kudlz-bg p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-[#8283ae]">Your referral code</p>
              <p className="mt-1 font-mono text-[22px] font-bold tracking-wider text-kudlz-primary">{details.code}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copy(details.code, "Referral code copied.")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-kudlz-primary px-3.5 text-[14px] font-semibold text-kudlz-primary hover:bg-white"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" /> Copy code
                </button>
                <button
                  type="button"
                  onClick={() => copy(link, "Referral link copied.")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-kudlz-primary px-3.5 text-[14px] font-semibold text-kudlz-primary hover:bg-white"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" /> Copy link
                </button>
                <button
                  type="button"
                  onClick={share}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-kudlz-primary px-3.5 text-[14px] font-semibold text-white hover:bg-kudlz-dark"
                >
                  <Check className="h-4 w-4" aria-hidden="true" /> Share with friends
                </button>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-kudlz-divider p-3">
                <dt className="text-[12px] text-[#8283ae]">Friends referred</dt>
                <dd className="mt-1 text-[18px] font-bold text-kudlz-primary">{referrals.length}</dd>
              </div>
              <div className="rounded-xl border border-kudlz-divider p-3">
                <dt className="text-[12px] text-[#8283ae]">Rewarded</dt>
                <dd className="mt-1 text-[18px] font-bold text-kudlz-primary">{successful}</dd>
              </div>
              <div className="rounded-xl border border-kudlz-divider p-3">
                <dt className="text-[12px] text-[#8283ae]">Earned</dt>
                <dd className="mt-1 text-[18px] font-bold text-kudlz-primary">{formatCurrency(history?.earned ?? 0, "inr")}</dd>
              </div>
            </dl>
          </>
        )}
      </div>

      {details && (
        <>
          <form onSubmit={redeem} className="border-b border-kudlz-divider p-4">
            <label htmlFor="friend-referral-code" className="text-[14px] font-semibold text-kudlz-primary">
              Have a friend&apos;s code?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="friend-referral-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={64}
                autoCapitalize="characters"
                autoComplete="off"
                disabled={busy}
                className="min-w-0 flex-1 rounded-xl border border-kudlz-border px-3 py-2 text-[15px] uppercase"
              />
              <button
                disabled={busy || !code.trim()}
                className="rounded-xl bg-kudlz-primary px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Applying..." : "Apply code"}
              </button>
            </div>
          </form>

          <div className="p-4">
            <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#8283ae]">Your referrals</h3>
            {referrals.length === 0 ? (
              <p className="mt-2 text-[14px] text-[#8283ae]">No referrals yet. Share your code to invite a friend.</p>
            ) : (
              <ul className="mt-2 divide-y divide-kudlz-divider">
                {referrals.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 py-2 text-[14px]">
                    <span>{formatDate(item.created_at)}</span>
                    <span className="text-right text-[#414284]">
                      {STATUS_LABEL[item.status]}
                      {item.status === "completed" && ` · +${formatCurrency(item.reward ?? history?.per_referral ?? 0, "inr")}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[13px] leading-5 text-[#8283ae]">
              One welcome reward per customer, and codes work in this store only. Rewards are wallet credit: use them
              at checkout, they cannot be withdrawn. A friend&apos;s order that is returned reverses your reward.
            </p>
          </div>
        </>
      )}
    </section>
  )
}
