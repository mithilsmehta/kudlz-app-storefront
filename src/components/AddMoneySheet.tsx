"use client"

/**
 * "Add money to wallet" — the sheet that takes a payment.
 *
 * It does three things in sequence and the sequence is the whole design:
 *
 *   1. Ask for an amount, and validate it HERE as well as on the backend. Not
 *      because the client can be trusted — it cannot, and the backend refuses
 *      independently — but because a customer who types ₹50 should be told the
 *      minimum before a payment sheet opens, not after.
 *   2. Open Razorpay Checkout against an order the backend created.
 *   3. Hand the signed result back for the backend to verify and credit.
 *
 * WHAT HAPPENS WHEN STEP 3 FAILS is the part worth reading. The customer may
 * well have paid: Razorpay took the money at step 2 and step 3 is only our
 * confirmation of it. So a failure here NEVER says "your top-up failed". The
 * backend also receives a webhook for the same payment and credits from
 * whichever arrives first, so its error messages are written as "not confirmed
 * yet, check again in a few minutes" — and this component shows them verbatim
 * rather than substituting anything of its own.
 *
 * The one message this component writes itself is for a dismissed Razorpay
 * modal, because that is the only outcome it can be sure about: no payment was
 * attempted, so saying so is safe.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import { Wallet, X } from "@/components/icons"
import {
  confirmWalletTopup,
  startWalletTopup,
  type WalletSummary,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { openRazorpayCheckout } from "@/lib/razorpay"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { useFocusTrap } from "@/lib/useFocusTrap"

/** Paise → rupees. Mirrors the backend's `toRupees`; see the note in api.ts. */
const toRupees = (paise: number): number => Math.round(paise) / 100

export default function AddMoneySheet({
  open,
  wallet,
  customerName,
  customerEmail,
  onClose,
  onCredited,
}: {
  open: boolean
  wallet: WalletSummary
  customerName?: string
  customerEmail?: string
  onClose: () => void
  /** Called with the fresh balance once money has actually landed. */
  onCredited: (next: WalletSummary) => void
}) {
  /*
   * The amount, held as the STRING the customer typed rather than as a number.
   *
   * A number would force a decision about what an empty field means and would
   * fight the customer over leading zeroes and a half-typed "1" on the way to
   * "1000". It is parsed once, below.
   */
  const [amount, setAmount] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, open)

  /*
   * `busy` mirrored into a ref, read by the Escape handler below.
   *
   * The handler is bound once when the sheet opens, so a plain `busy` read
   * inside it would be captured at that moment and would always be false —
   * meaning Escape would close the sheet mid-payment, which is exactly what the
   * check is there to prevent. Adding `busy` to the effect's dependencies would
   * fix the staleness by re-binding the listener on every keystroke, which is
   * worse. A ref is always current and never re-binds anything.
   */
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    if (!open) return
    setAmount("")
    setError(null)
    inputRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      /*
       * Escape closes, but never mid-payment. Unmounting while a payment is in
       * flight abandons the confirm call, leaving the credit entirely to the
       * webhook — which does arrive, but the customer watches their balance not
       * change and concludes the money is gone.
       */
      if (e.key === "Escape" && !busyRef.current) onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const amountPaise = useMemo(() => {
    const rupees = Number(amount)
    if (!Number.isFinite(rupees)) return 0
    return Math.round(rupees * 100)
  }, [amount])

  /**
   * Why this amount cannot be added, or null.
   *
   * A restatement of the backend's `topupRefusalReason`, and the duplication is
   * accepted on purpose so the customer gets an answer as they type instead of
   * after a round trip. Every LIMIT it tests comes down from the backend on
   * `wallet`, so the two cannot disagree about the numbers — only, briefly,
   * about a balance that changed in another tab, and there the backend wins.
   */
  const refusal = useMemo((): string | null => {
    if (!amount.trim()) return null
    if (!Number.isFinite(Number(amount))) return "Enter an amount in rupees."
    if (amountPaise % 100 !== 0) return "Please enter a whole rupee amount."
    if (amountPaise < wallet.min_topup_paise) {
      return `The smallest amount you can add is ${formatCurrency(
        wallet.min_topup,
        "inr"
      )}.`
    }
    if (amountPaise > wallet.max_topup_paise) {
      return `You can add up to ${formatCurrency(
        wallet.max_topup,
        "inr"
      )} at a time.`
    }
    if (wallet.can_add_paise <= 0) {
      return `Your wallet is already at its ${formatCurrency(
        wallet.max_balance,
        "inr"
      )} limit. Spend some of your balance before adding more.`
    }
    if (amountPaise > wallet.can_add_paise) {
      return `A wallet can hold up to ${formatCurrency(
        wallet.max_balance,
        "inr"
      )}, so you can add ${formatCurrency(wallet.can_add, "inr")} more right now.`
    }
    return null
  }, [amount, amountPaise, wallet])

  const canSubmit = Boolean(amount.trim()) && !refusal && !busy

  /*
   * Presets, filtered against the remaining headroom.
   *
   * A ₹5,000 button on a wallet with ₹800 of room left would be a button that
   * cannot work, and this is a money screen — every control on it should do
   * what it says.
   */
  const presets = (wallet.topup_presets_paise ?? []).filter(
    (paise) => paise <= wallet.can_add_paise
  )

  const submit = async () => {
    if (!canSubmit) return

    setBusy(true)
    setError(null)

    try {
      /* 1. The backend creates the Razorpay order and remembers the attempt. */
      const intent = await startWalletTopup(amountPaise)

      /* 2. The customer pays, inside Razorpay's own sheet. */
      const handshake = await openRazorpayCheckout({
        keyId: intent.razorpay.key_id,
        orderId: intent.razorpay.order_id,
        amountInPaise: intent.razorpay.amount_in_paise,
        currency: intent.razorpay.currency,
        storeName: "KUDLZ Pet Store",
        description: `Add ${formatCurrency(
          toRupees(amountPaise),
          "inr"
        )} to your wallet`,
        customer: {
          name: customerName,
          email: customerEmail ?? intent.razorpay.prefill_email ?? undefined,
        },
      })

      /*
       * 3. Confirm. The backend verifies the signature and reads the payment
       * back from Razorpay before crediting; nothing about this handshake is
       * treated as proof of payment on its own.
       */
      const result = await confirmWalletTopup(intent.topup.id, {
        razorpay_payment_id: handshake.razorpay_payment_id,
        razorpay_signature: handshake.razorpay_signature,
      })

      onCredited(result.wallet)
      onClose()
    } catch (e: any) {
      /*
       * Shown verbatim, and this is the important line in the file.
       *
       * The backend's messages here are carefully worded — "your payment went
       * through but we could not confirm it just yet; it will appear in your
       * wallet within a few minutes" — because the money may genuinely be on its
       * way via the webhook. Replacing them with anything of our own, however
       * well meant, would tell a customer their payment failed when it did not.
       *
       * The one exception is a dismissed modal, which `openRazorpayCheckout`
       * rejects with "Payment was cancelled." That is safe to show as-is too:
       * nothing was charged.
       */
      setError(
        e?.message ||
          "We could not complete that just now. If money has left your account it will appear in your wallet shortly."
      )
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div ref={trapRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-kudlz-primary/40 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-money-title"
      /*
       * A backdrop click closes, but NOT while a payment is in flight. Closing
       * mid-flight would unmount the component that is waiting to confirm the
       * payment, leaving the credit entirely to the webhook — which would
       * arrive, but the customer would watch their balance not change and
       * conclude the money was lost.
       */
      onClick={() => {
        if (!busy) onClose()
      }}
    >
      <div
        className="w-full max-w-md rounded-t-kudlz-card bg-white p-5 sm:rounded-kudlz-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="add-money-title"
              className="flex items-center gap-2 text-lg font-bold text-kudlz-primary"
            >
              <Wallet className="h-5 w-5 text-kudlz-primary" aria-hidden="true" />
              Add money
            </h2>
            <p className="mt-0.5 text-[13px] text-[#8283ae]">
              Balance {formatCurrency(wallet.balance, "inr")} · you can add up to{" "}
              {formatCurrency(wallet.can_add, "inr")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg p-1 text-[#9d9ec0] transition-colors hover:bg-kudlz-bg disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>
        )}

        {presets.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {presets.map((paise) => (
              <button
                key={paise}
                type="button"
                disabled={busy}
                onClick={() => setAmount(String(toRupees(paise)))}
                className={`h-10 rounded-xl border px-4 text-[14px] font-semibold transition-colors disabled:opacity-50 ${
                  amountPaise === paise
                    ? "border-kudlz-primary bg-kudlz-surface text-kudlz-primary"
                    : "border-kudlz-border bg-white text-[#414284] hover:bg-kudlz-bg"
                }`}
              >
                {formatCurrency(toRupees(paise), "inr")}
              </button>
            ))}
          </div>
        )}

        <label
          htmlFor="add-money-amount"
          className="mt-4 block text-[13px] font-semibold text-kudlz-primary"
        >
          Amount
        </label>
        <div className="mt-1.5 flex h-12 items-center rounded-xl border border-kudlz-border bg-white px-3 focus-within:border-kudlz-primary">
          <span className="text-[15px] font-semibold text-[#8283ae]">₹</span>
          <input
            ref={inputRef}
            id="add-money-amount"
            /*
             * `inputMode="numeric"` rather than `type="number"`, so a phone
             * shows a number pad without the spinner arrows and scroll-wheel
             * behaviour a number input brings — the latter being a genuinely bad
             * idea on a field that decides how much someone is charged.
             */
            inputMode="numeric"
            autoComplete="off"
            placeholder="500"
            value={amount}
            disabled={busy}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") void submit()
            }}
            className="ml-1 h-full flex-1 bg-transparent text-[15px] font-semibold text-kudlz-primary outline-none disabled:opacity-60"
          />
        </div>

        {refusal && (
          <p className="mt-1.5 text-[12px] text-[#b4482f]">{refusal}</p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-kudlz-primary text-[15px] font-semibold text-white transition-colors hover:bg-kudlz-dark disabled:opacity-50"
        >
          {busy ? (
            <Spinner className="h-5 w-5 text-white" label="Adding money" />
          ) : (
            `Add ${
              amountPaise > 0 ? formatCurrency(toRupees(amountPaise), "inr") : "money"
            }`
          )}
        </button>

        {/*
          Stated plainly, at the moment of payment, because it is the one thing
          about this wallet a customer could reasonably be surprised by later.
          Money in the wallet can be spent on orders and cannot be sent back to
          a card or a bank account — see the note on the transaction model in
          apps/backend/src/modules/wallet. Hiding that until somebody asks for a
          refund would be the wrong way round.
        */}
        <p className="mt-3 text-center text-[12px] text-[#8283ae]">
          Wallet money can be used on any KUDLZ order. It cannot be withdrawn or
          transferred back to your bank.
        </p>
      </div>
    </div>
  )
}
