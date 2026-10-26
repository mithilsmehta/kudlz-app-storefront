"use client"

/**
 * "Cancel this order?" — including the choice of where the money goes.
 *
 * A plain ConfirmDialog was enough while a cancellation had exactly one
 * outcome. It no longer does: an order paid by card or UPI can be refunded to
 * that card, or credited to the store wallet instantly, and that is the
 * customer's decision to make. So this dialog exists rather than a third
 * argument to ConfirmDialog, because the decision needs explaining and a
 * confirm dialog whose message is three paragraphs long has stopped being one.
 *
 * WHAT THE CHOICE DOES AND DOES NOT COVER, because it is easy to misread:
 *
 *   It covers only the part of the order that was CAPTURED THROUGH RAZORPAY.
 *   Anything the order paid from the wallet already goes back to the wallet
 *   automatically — that is the customer's own money returning where it came
 *   from, and there is nothing to decide. The copy below says so rather than
 *   leaving it implied, because a customer who paid half from their wallet needs
 *   to know that half is safe whichever option they pick.
 *
 * THE DEFAULT IS THE CARD, deliberately. Wallet credit is faster and is what
 * most people choose, but it converts a refundable payment into store credit
 * that cannot be withdrawn — so it has to be picked, never pre-selected on the
 * customer's behalf. The trade is stated in as many words on the option itself.
 *
 * When there is nothing captured — an order paid entirely from the wallet and
 * points, or a legacy Cash-on-Delivery order from before COD was withdrawn —
 * the choice is not shown at all, because
 * there would be nothing for it to move. The dialog is then a plain
 * confirmation, and the backend refuses the wallet option on such an order
 * anyway.
 */

import { useEffect, useRef, useState } from "react"
import { CreditCard, Wallet, X } from "@/components/icons"
import { formatCurrency } from "@/lib/currency"
import type { RefundDestination } from "@/lib/api"
import { useFocusTrap } from "@/lib/useFocusTrap"

export default function CancelOrderDialog({
  open,
  /**
   * Whether this order has a card/UPI payment to move. When false the dialog is
   * a plain confirmation — see the note above.
   */
  hasCapturedPayment,
  /** Rupees the order paid from the wallet, which always comes back there. */
  walletPortion,
  currencyCode,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  hasCapturedPayment: boolean
  walletPortion: number
  currencyCode?: string
  busy: boolean
  onConfirm: (refundTo: RefundDestination) => void
  onCancel: () => void
}) {
  const [destination, setDestination] = useState<RefundDestination>("original")
  const keepRef = useRef<HTMLButtonElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, open)

  /*
   * `busy` mirrored into a ref for the Escape handler, for the same reason
   * AddMoneySheet does it: the handler is bound once when the dialog opens, so
   * a plain read of `busy` would be captured then and would always be false —
   * letting Escape dismiss the dialog while the cancellation is in flight.
   */
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    if (!open) return
    setDestination("original")
    /*
     * Focus lands on "Keep order", not on the destructive action. Matches
     * ConfirmDialog's intent for a destructive prompt — an Enter press on a
     * dialog somebody has not read should do the safe thing.
     */
    keepRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) onCancel()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onCancel])

  if (!open) return null

  const options: {
    value: RefundDestination
    label: string
    detail: string
    Icon: typeof CreditCard
  }[] = [
    {
      value: "original",
      label: "Back to my card / UPI",
      detail: "Arrives in 5–7 working days",
      Icon: CreditCard,
    },
    {
      value: "wallet",
      label: "Into my KUDLZ Wallet",
      /*
       * Both halves of the trade, in one line, on the option itself. A customer
       * choosing speed should know what they are giving up at the moment they
       * choose it rather than when they later ask for their money back.
       */
      detail: "Instant, and can be spent on any order, but not withdrawn",
      Icon: Wallet,
    },
  ]

  return (
    <div ref={trapRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-kudlz-primary/40 p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-title"
      onClick={() => {
        if (!busy) onCancel()
      }}
    >
      <div
        className="w-full max-w-md rounded-kudlz-card bg-white p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="cancel-order-title"
            className="text-lg font-bold text-kudlz-ink"
          >
            Cancel this order?
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg p-1 text-kudlz-faint transition-colors hover:bg-kudlz-bg disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-[13px] text-kudlz-muted">
          This cannot be undone.
          {walletPortion > 0 && (
            <>
              {" "}
              The {formatCurrency(walletPortion, currencyCode)} you paid from your
              wallet goes straight back to your wallet.
            </>
          )}
        </p>

        {hasCapturedPayment && (
          <>
            <p className="mt-4 text-[13px] font-semibold text-kudlz-ink">
              Where should the rest be refunded?
            </p>
            <ul className="mt-2 space-y-2">
              {options.map(({ value, label, detail, Icon }) => {
                const selected = destination === value
                return (
                  <li key={value}>
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 ${
                        selected
                          ? "border-kudlz-primary ring-1 ring-kudlz-primary"
                          : "border-kudlz-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name="refund-destination"
                        className="sr-only"
                        checked={selected}
                        disabled={busy}
                        onChange={() => setDestination(value)}
                      />
                      <Icon
                        className="h-5 w-5 shrink-0 text-kudlz-primary"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-kudlz-ink">
                          {label}
                        </span>
                        <span className="block text-[12px] text-kudlz-muted">
                          {detail}
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <div className="mt-5 flex gap-3">
          <button
            ref={keepRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-12 flex-1 rounded-xl border border-kudlz-hairline bg-white text-[15px] font-semibold text-kudlz-body disabled:opacity-50"
          >
            Keep order
          </button>
          <button
            type="button"
            onClick={() => onConfirm(destination)}
            disabled={busy}
            className="h-12 flex-1 rounded-xl bg-kudlz-danger text-[15px] font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Cancelling…" : "Cancel order"}
          </button>
        </div>
      </div>
    </div>
  )
}
