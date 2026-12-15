"use client"

/**
 * The "KUDLZ Wallet" panel on the account page.
 *
 * Collapsed it is one line — the balance, and a button to add to it. Tapping it
 * opens the statement: every movement, dated, with the order it belongs to.
 *
 * Built alongside LoyaltyPoints.tsx and deliberately the same shape, because the
 * two sit next to each other on the account page and a customer should not have
 * to learn two interactions. Three things differ, and each is because this
 * balance is money rather than points:
 *
 *   THE STATEMENT IS NOT OPTIONAL. A points balance a customer cannot audit is
 *   a minor trust problem. A money balance they cannot audit is a bank account
 *   with no statement, so the panel opens onto one and the top-up attempts are
 *   in it.
 *
 *   FAILED TOP-UPS ARE SHOWN. They are not on the ledger — no money moved — and
 *   they are the answer to the most common wallet question there is. A statement
 *   that showed only successful movements would answer "I added ₹500 and it's
 *   not there" with silence.
 *
 *   THE NO-WITHDRAWAL RULE IS STATED. Once in the top-up sheet at the moment of
 *   payment, and once here, because a customer discovering it when they want
 *   their money back would be discovering it too late.
 *
 * THE STATEMENT IS NOT BEHIND A DISCLOSURE. It used to be: the balance row was
 * a button, and the statement slid open beneath it on click and was only
 * fetched at that point. Now that this panel has a page to itself
 * (/profile/wallet) the statement IS the page, so hiding it behind a click
 * asked the customer to open the thing they had just navigated to. Balance and
 * statement are fetched together.
 *
 * A filter row sits above the list instead — derived from the statement, so a
 * customer is only offered the kinds of movement their own history contains.
 *
 * Renders nothing for a signed-out visitor: every route behind it is scoped to
 * the auth token, so there is nothing to show and the page already offers
 * sign-in buttons.
 */

import { REFERRALS_ENABLED } from "@/lib/features"
import { useEffect, useRef, useState } from "react"
import {
  ArrowDownToLine,
  ArrowUpRight,
  Clock,
  Plus,
  RotateCcw,
  Users,
  Wallet as WalletIcon,
} from "@/components/icons"
import {
  getWalletHistory,
  getWalletSummary,
  type WalletSummary,
  type WalletTopup,
  type WalletTransaction,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { formatOrderReference } from "@/lib/order-reference"
import AddMoneySheet from "@/components/AddMoneySheet"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"

/**
 * "14 Aug 2026" — the date alone, deliberately without a time.
 *
 * The same choice LoyaltyPoints makes, and for the same reason: somebody
 * reconciling their wallet against their orders cares which day, and a
 * timestamp to the minute reads as more precision than a row deserves. A
 * dispute needs the timestamp, and that is what the Razorpay payment id shown
 * against a top-up is for.
 */
const formatDate = (iso: string): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

/** What a movement is called on screen. */
const rowLabel = (tx: WalletTransaction): string => {
  switch (tx.type) {
    case "topup":
      return "Money added"
    case "spend":
      return "Paid for order"
    case "refund":
      /*
       * The two refund kinds read differently on purpose. Getting your own
       * wallet money back after a cancellation needs no explanation; a card
       * payment you chose to take as wallet credit does, because you decided
       * that and the money is not going back to your card.
       */
      return tx.refund_source === "razorpay"
        ? "Order cancelled, refunded to wallet"
        : "Refund for cancelled order"
    case "referral":
      return tx.description ?? "Referral reward"
    case "referral_reversal":
      return tx.description ?? "Referral reward reversed"
    case "adjustment":
      /*
       * The staff-written reason, which is the whole content of the row —
       * "Goodwill credit for the delayed delivery". The generic fallback should
       * never appear: the backend refuses an adjustment with no reason.
       */
      return tx.description ?? "Adjustment"
    default:
      return tx.description ?? "Adjustment"
  }
}

const RowIcon = ({ tx }: { tx: WalletTransaction }) => {
  const className = "h-4 w-4 shrink-0"
  if (tx.type === "topup") {
    return (
      <ArrowDownToLine
        className={`${className} text-[#4f508d]`}
        aria-hidden="true"
      />
    )
  }
  if (tx.type === "referral" || tx.type === "referral_reversal") {
    return <Users className={`${className} text-[#4f508d]`} aria-hidden="true" />
  }
  if (tx.type === "refund") {
    return (
      <RotateCcw className={`${className} text-[#4f508d]`} aria-hidden="true" />
    )
  }
  return (
    <ArrowUpRight
      className={`${className} text-[#414284]`}
      aria-hidden="true"
    />
  )
}

/**
 * ============================================================
 * STATEMENT FILTERS
 * ============================================================
 *
 * The four movement types read as three questions a customer actually asks of
 * a wallet: what went in, what went out, and what came back. Refunds and
 * adjustments are grouped as "Refunds" because both are money returning to the
 * balance without the customer having paid it in.
 */
type WalletFilterId = "all" | "topup" | "spend" | "refund" | "referral"

const FILTERS: Array<{
  id: WalletFilterId
  label: string
  match: (tx: WalletTransaction) => boolean
}> = [
  { id: "all", label: "All", match: () => true },
  { id: "topup", label: "Added", match: (tx) => tx.type === "topup" },
  { id: "spend", label: "Spent", match: (tx) => tx.type === "spend" },
  {
    id: "refund",
    label: "Refunds",
    match: (tx) => tx.type === "refund" || tx.type === "adjustment",
  },
  // Phase 2 (lib/features.ts): the tab returns with referrals. Past referral
  // rows still show under "All", labelled as before.
  ...(REFERRALS_ENABLED
    ? [
        {
          id: "referral" as const,
          label: "Referrals",
          match: (tx: WalletTransaction) => tx.type === "referral" || tx.type === "referral_reversal",
        },
      ]
    : []),
]

function StatementRow({ tx }: { tx: WalletTransaction }) {
  const credited = tx.amount_paise > 0

  return (
    <li className="flex items-start gap-3 border-b border-kudlz-divider px-4 py-3 last:border-b-0">
      <span className="mt-0.5">
        <RowIcon tx={tx} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-kudlz-primary">
          {rowLabel(tx)}
          {tx.order_id && (
            <span className="font-mono text-[13px] font-normal text-[#8283ae]">
              {" "}
              {formatOrderReference({ id: tx.order_id, display_id: tx.order_display_id })}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] text-[#8283ae]">
          {formatDate(tx.created_at)}
          {" · "}
          {/* The running balance, so the arithmetic can be followed down the
              list instead of added up by hand. */}
          Balance {formatCurrency(tx.balance_after, "inr")}
        </span>
      </span>
      <span
        className={`shrink-0 text-[14px] font-bold tabular-nums ${
          credited ? "text-[#4f508d]" : "text-[#414284]"
        }`}
      >
        {credited ? "+" : "−"}
        {formatCurrency(Math.abs(tx.amount), "inr")}
      </span>
    </li>
  )
}

/**
 * An attempt that never became a movement.
 *
 * Only unsuccessful ones are rendered — a `paid` top-up is already on the
 * statement as a `topup` row, and showing it twice would make one payment look
 * like two.
 */
function AttemptRow({ topup }: { topup: WalletTopup }) {
  const failed = topup.status === "failed"

  return (
    <li className="flex items-start gap-3 border-b border-kudlz-divider px-4 py-3 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-[#414284]">
          {failed ? "Payment failed" : "Payment not completed"}
        </span>
        <span className="mt-0.5 block text-[13px] text-[#8283ae]">
          {formatDate(topup.created_at)} · {formatCurrency(topup.amount, "inr")}{" "}
          · nothing was charged
        </span>
      </span>
    </li>
  )
}

export default function Wallet({
  signedIn,
  customerName,
  customerEmail,
  onSummary,
}: {
  signedIn: boolean
  customerName?: string
  customerEmail?: string
  /**
   * Reports the balance up to the account page, which shows it as a stat tile
   * above this panel. Passing it up rather than letting the page fetch its own
   * copy keeps one request and one number — two fetches of /wallet/balance on
   * one screen could render a tile and a panel that disagree.
   */
  onSummary?: (summary: WalletSummary | null) => void
}) {
  const [summary, setSummary] = useState<WalletSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const [statement, setStatement] = useState<WalletTransaction[] | null>(null)
  const [attempts, setAttempts] = useState<WalletTopup[]>([])
  /*
   * Starts true: the statement is now fetched on mount, so a `false` here would
   * render "Nothing here yet" for the one frame before the request lands — an
   * empty wallet is a distressing thing to flash at somebody who has money in
   * theirs.
   */
  const [statementLoading, setStatementLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [addOpen, setAddOpen] = useState(false)

  /*
   * The reporting callback is held in a ref rather than read straight from
   * props inside the effect below. It is not a reason to re-fetch the balance,
   * and a caller who passes an inline arrow would otherwise make it one — a new
   * function identity every render, and a request on every one of them.
   */
  const onSummaryRef = useRef(onSummary)
  useEffect(() => {
    onSummaryRef.current = onSummary
  }, [onSummary])

  useEffect(() => {
    if (!signedIn) {
      setLoading(false)
      return
    }

    let live = true
    getWalletSummary()
      .then((next) => {
        if (!live) return
        setSummary(next)
        onSummaryRef.current?.(next)
      })
      .finally(() => {
        if (live) setLoading(false)
      })

    return () => {
      live = false
    }
  }, [signedIn])

  /*
   * The statement, fetched alongside the balance rather than on first expand.
   *
   * It used to be lazy because most visits to the account page never opened the
   * panel. The statement is no longer behind a disclosure — on /profile/wallet
   * it is the page — so deferring it would only make the page fill in a beat
   * after it rendered.
   */
  useEffect(() => {
    if (!signedIn) return
    void loadStatement()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn])

  /** Which kind of movement to show. See FILTERS above. */
  const [filter, setFilter] = useState<WalletFilterId>("all")

  const loadStatement = async () => {
    setStatementLoading(true)
    setError(null)
    try {
      const history = await getWalletHistory()
      setStatement(history.transactions)
      /*
       * Only the attempts that produced nothing. A successful one is already on
       * the statement as a `topup` row.
       */
      setAttempts(history.topups.filter((t) => t.status !== "paid"))
    } catch (e: any) {
      setError(e?.message || "Could not load your wallet statement.")
    } finally {
      setStatementLoading(false)
    }
  }

  /*
   * Only the filters this customer's own statement can satisfy, plus All — a
   * tab that could only ever be empty is worse than no tab.
   */
  const availableFilters = FILTERS.filter(
    (option) =>
      option.id === "all" || (statement ?? []).some((tx) => option.match(tx)),
  )

  const activeFilter =
    FILTERS.find((option) => option.id === filter) ?? FILTERS[0]

  const visibleStatement = (statement ?? []).filter((tx) =>
    activeFilter.match(tx),
  )

  if (!signedIn) return null

  if (loading) {
    return (
      <section className="mb-4">
        <div className="flex justify-center rounded-[14px] border border-kudlz-border bg-white py-8">
          <Spinner className="h-6 w-6 text-kudlz-primary" label="Loading wallet" />
        </div>
      </section>
    )
  }

  /*
   * No summary means the balance call failed — signed out mid-session, or the
   * wallet module not deployed on this backend. Showing nothing is right: an
   * error card about a feature the customer never asked for is worse than its
   * absence.
   */
  if (!summary) return null

  return (
    <section className="mb-4">
      {/* ==================================================
          BALANCE
         ==================================================

         A plain card, not a disclosure button. The statement used
         to be hidden behind this row and opened by clicking it; it
         now renders below, so there is nothing here to click.
        */}
      <div data-account-balance className="rounded-[14px] border border-kudlz-border bg-white">
        <div className="account-balance-row flex items-center gap-3.5 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kudlz-surface">
            <WalletIcon className="h-5 w-5 text-kudlz-primary" aria-hidden="true" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold text-kudlz-primary">
              <small className="account-balance-label">Available balance</small><strong data-balance-value>{formatCurrency(summary.balance, "inr")}</strong>
            </span>
            <span className="mt-0.5 block text-[14px] text-[#8283ae]">
              {summary.balance_paise > 0
                ? "Use it at checkout, it covers the whole order if there's enough"
                : "Add money and pay in one tap at checkout"}
            </span>
          </span>

          {/*
            Only when the backend says top-ups work on this deployment. A button
            that fails on tap looks like a lost payment, which is the single
            worst thing for a money screen to look like.
          */}
          {summary.topup_available && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-kudlz-primary px-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          )}
        </div>

        {summary.reserved_paise > 0 && (
          <p className="border-t border-kudlz-divider px-4 py-3 text-[13px] text-[#8283ae]">
            {formatCurrency(summary.reserved, "inr")} of this is being used for
            an order you have open at checkout.
          </p>
        )}

        <p className="border-t border-kudlz-divider px-4 py-3 text-[13px] text-[#8283ae]">
          Wallet money can be used on any KUDLZ order. It cannot be withdrawn or
          transferred back to your bank.
        </p>
      </div>

      {/* ==================================================
          STATEMENT
         ================================================== */}

      <div className="mt-4 overflow-hidden rounded-[14px] border border-kudlz-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-kudlz-divider p-4">
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-[#8283ae]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Wallet statement
          </p>

          {/*
            FILTERS ARE DERIVED FROM THE STATEMENT, not a fixed row: a tab
            appears only when this customer's history actually contains that
            kind of movement, and the whole row is hidden when there is nothing
            to divide.
          */}
          {availableFilters.length > 1 && (
            <div
              role="group"
              aria-label="Filter wallet statement"
              className="flex flex-wrap gap-1.5"
            >
              {availableFilters.map((option) => {
                const active = filter === option.id

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                      active
                        ? "border-kudlz-coral bg-kudlz-coral-light text-kudlz-coral-ink"
                        : "border-kudlz-border bg-white text-[#64659b] hover:border-[#babbd2]"
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {error && (
          <div className="p-4">
            <ErrorBanner message={error} />
          </div>
        )}

        {statementLoading ? (
          <div className="flex justify-center py-10">
            <Spinner
              className="h-5 w-5 text-kudlz-primary"
              label="Loading statement"
            />
          </div>
        ) : visibleStatement.length > 0 ? (
          <ul>
            {visibleStatement.map((tx) => (
              <StatementRow key={tx.id} tx={tx} />
            ))}
          </ul>
        ) : (
          !error && (
            <p className="p-4 text-[14px] text-[#8283ae]">
              {statement && statement.length > 0
                ? "Nothing of that kind yet."
                : "Nothing here yet. Add money to your wallet and it will show up as soon as the payment goes through."}
            </p>
          )
        )}

        {/*
          Unsuccessful top-ups, below the statement and labelled as separate
          from it, because they are not movements — no money left the
          customer's account. This block is the answer to "I added money and
          it's not there", and it says "nothing was charged" in as many words
          rather than leaving that to be inferred.

          Not filtered: these are attempts rather than transactions, so none of
          the movement filters above describes them.
        */}
        {attempts.length > 0 && (
          <>
            <p className="border-t border-kudlz-divider px-4 pb-1 pt-3 text-[12px] font-bold uppercase tracking-wide text-[#8283ae]">
              Payments that didn&apos;t go through
            </p>
            <ul>
              {attempts.map((topup) => (
                <AttemptRow key={topup.id} topup={topup} />
              ))}
            </ul>
          </>
        )}
      </div>

      <AddMoneySheet
        open={addOpen}
        wallet={summary}
        customerName={customerName}
        customerEmail={customerEmail}
        onClose={() => setAddOpen(false)}
        onCredited={(next) => {
          setSummary(next)
          /*
           * The statement now has a row it did not have. Refetched rather than
           * patched, because the balance the backend just returned is
           * authoritative and reconstructing the ledger row on the client would
           * be guessing at `balance_after`.
           *
           * Unconditional now that the statement is always on screen — there is
           * no closed state left in which the refetch could be deferred.
           */
          void loadStatement()
        }}
      />
    </section>
  )
}
