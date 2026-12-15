"use client"

/**
 * The "KUDLZ Points" panel on the account page.
 *
 * Collapsed it is one line — the balance and what it is worth. Tapping it opens
 * the history: every movement, dated, with the order it came from. That is the
 * point of the panel rather than a nicety; a balance a customer cannot audit is
 * a balance they have to take on trust, and "where did my points go?" is the
 * first question a loyalty program gets asked.
 *
 * THE LEDGER IS NOT BEHIND A DISCLOSURE. It used to be: the balance row was a
 * button, and the history slid open beneath it on click and was only fetched at
 * that point. Now that this panel has a page to itself (/profile/points) the
 * history IS the page, so hiding it behind a click asked the customer to open
 * the thing they had just navigated to. Balance and history are fetched
 * together, in parallel.
 *
 * A filter row sits above the list instead — derived from the ledger, so a
 * customer is only offered the kinds of movement their own history contains.
 *
 * Renders nothing for a signed-out visitor: the routes behind it are scoped to
 * the auth token, so there is nothing to show and the page already offers
 * sign-in buttons.
 */

import { useEffect, useRef, useState } from "react"
import { Clock, Sparkles } from "@/components/icons"
import {
  getLoyaltyHistory,
  getLoyaltySummary,
  type LoyaltySummary,
  type LoyaltyTransaction,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { formatOrderReference } from "@/lib/order-reference"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"

/**
 * "14 Aug 2026" — the date alone, deliberately without a time.
 *
 * A customer reconciling points against their orders cares which day, and a
 * timestamp to the minute on a row that says "+12 points" reads as more
 * precision than the fact deserves.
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

/**
 * What a movement is called on screen.
 *
 * The backend sends a plain description ("Earned on your order") and the order
 * id, never a formatted reference — formatOrderReference is the single place
 * that decides an order is called KUDLZ-8F2A, so the history and the orders list
 * can never name the same order differently.
 */
const rowLabel = (tx: LoyaltyTransaction): string => {
  switch (tx.type) {
    case "earn":
      return "Earned on order"
    case "redeem":
      return "Used on order"
    case "reverse_earn":
      return "Reversed, order cancelled"
    case "reverse_redeem":
      return "Returned, order cancelled"
    default:
      return tx.description ?? "Adjustment"
  }
}

/**
 * ============================================================
 * HISTORY FILTERS
 * ============================================================
 *
 * The ledger has four movement types, which read as three things a customer
 * would actually look for: what they earned, what they spent, and what came
 * back after a cancellation. Both reversal types are grouped under "Reversed"
 * because the distinction between reversing an earn and reversing a redemption
 * is an accounting one, not a question anybody asks of their own history.
 */
type LoyaltyFilterId = "all" | "earn" | "redeem" | "reversed"

const FILTERS: Array<{
  id: LoyaltyFilterId
  label: string
  match: (tx: LoyaltyTransaction) => boolean
}> = [
  { id: "all", label: "All", match: () => true },
  { id: "earn", label: "Earned", match: (tx) => tx.type === "earn" },
  { id: "redeem", label: "Used", match: (tx) => tx.type === "redeem" },
  {
    id: "reversed",
    label: "Reversed",
    match: (tx) => tx.type === "reverse_earn" || tx.type === "reverse_redeem",
  },
]

function HistoryRow({ tx }: { tx: LoyaltyTransaction }) {
  const credited = tx.points > 0

  return (
    <li className="flex items-start gap-3 border-b border-kudlz-divider px-4 py-3 last:border-b-0">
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
          {/* The running balance, so a customer can follow the arithmetic down
              the list instead of adding the column up themselves. */}
          Balance {tx.balance_after}
        </span>
      </span>
      <span
        className={`shrink-0 text-[14px] font-bold tabular-nums ${
          credited ? "text-[#4f508d]" : "text-[#414284]"
        }`}
      >
        {credited ? "+" : "−"}
        {Math.abs(tx.points)}
      </span>
    </li>
  )
}

export default function LoyaltyPoints({
  signedIn,
  onSummary,
}: {
  signedIn: boolean
  /** Reports the balance up to the account page's stat tile — see Wallet. */
  onSummary?: (summary: LoyaltySummary | null) => void
}) {
  const [summary, setSummary] = useState<LoyaltySummary | null>(null)
  const [loading, setLoading] = useState(true)

  const [history, setHistory] = useState<LoyaltyTransaction[] | null>(null)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /** Which kind of movement to show. See FILTERS below. */
  const [filter, setFilter] = useState<LoyaltyFilterId>("all")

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

    /*
     * Balance and history together, in parallel.
     *
     * History used to be fetched lazily on first expand, because most visits to
     * the account page never opened the panel. The ledger is no longer behind a
     * disclosure — it is the point of this page — so deferring it would only
     * mean the page renders and then visibly fills in a beat later.
     */
    getLoyaltySummary()
      .then((next) => {
        if (!live) return
        setSummary(next)
        onSummaryRef.current?.(next)
      })
      .finally(() => {
        if (live) setLoading(false)
      })

    getLoyaltyHistory()
      .then((next) => {
        if (live) setHistory(next)
      })
      .catch((e: any) => {
        if (live) {
          setError(e?.message || "Could not load your points history.")
        }
      })
      .finally(() => {
        if (live) setHistoryLoading(false)
      })

    return () => {
      live = false
    }
  }, [signedIn])

  /*
   * Only the filters this customer's own ledger can satisfy, plus All. A tab
   * that would always be empty is worse than no tab.
   */
  const availableFilters = FILTERS.filter(
    (option) =>
      option.id === "all" || (history ?? []).some((tx) => option.match(tx)),
  )

  const activeFilter =
    FILTERS.find((option) => option.id === filter) ?? FILTERS[0]

  const visibleHistory = (history ?? []).filter((tx) => activeFilter.match(tx))

  if (!signedIn) return null

  if (loading) {
    return (
      <section className="mb-4">
        <div className="flex justify-center rounded-[14px] border border-kudlz-border bg-white py-8">
          <Spinner className="h-6 w-6 text-kudlz-primary" label="Loading points" />
        </div>
      </section>
    )
  }

  /*
   * No summary means the balance call failed — signed out mid-session, or the
   * loyalty module not deployed on this backend. Showing nothing is right:
   * an error card about a feature the customer never asked for is worse than
   * its absence.
   */
  if (!summary) return null

  return (
    <section className="mb-4">
      {/* ==================================================
          BALANCE
         ==================================================

         A plain card, not a disclosure button. The history used
         to be hidden behind this row and opened by clicking it;
         it now renders below, so there is nothing here to click.
        */}
      <div data-account-balance className="rounded-[14px] border border-kudlz-border bg-white p-4">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kudlz-surface">
            <Sparkles className="h-5 w-5 text-kudlz-primary" aria-hidden="true" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold text-kudlz-primary">
              <small className="account-balance-label">Your KUDLZ Points</small><strong data-balance-value>{summary.balance}</strong>
            </span>
            <span className="mt-0.5 block text-[14px] text-[#8283ae]">
              {summary.balance > 0
                ? `Worth ${formatCurrency(summary.value, "inr")} off your next order`
                : `Earn 1 point for every ₹100 you spend`}
            </span>
          </span>
        </div>

        {/*
          Only shown when a different checkout is holding points, because
          otherwise the balance above is the whole story and a second number
          would just raise a question.
        */}
        {summary.reserved_points > 0 && (
          <p className="mt-3 border-t border-kudlz-divider pt-3 text-[13px] text-[#8283ae]">
            {summary.reserved_points} of these points are applied to an order
            you have open at checkout.
          </p>
        )}
      </div>

      {/* ==================================================
          HISTORY
         ================================================== */}

      <div className="mt-4 overflow-hidden rounded-[14px] border border-kudlz-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-kudlz-divider p-4">
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-[#8283ae]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Points history
          </p>

          {/*
            FILTERS ARE DERIVED FROM THE LEDGER, not rendered as a fixed row.
            A filter only appears when this customer's history actually
            contains that kind of movement, so nobody is offered a "Reversed"
            tab that can only ever be empty. The whole row is hidden when
            there is nothing to divide.
          */}
          {availableFilters.length > 1 && (
            <div
              role="group"
              aria-label="Filter points history"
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

        {historyLoading ? (
          <div className="flex justify-center py-10">
            <Spinner
              className="h-5 w-5 text-kudlz-primary"
              label="Loading history"
            />
          </div>
        ) : visibleHistory.length > 0 ? (
          <ul>
            {visibleHistory.map((tx) => (
              <HistoryRow key={tx.id} tx={tx} />
            ))}
          </ul>
        ) : (
          !error && (
            <p className="p-4 text-[14px] text-[#8283ae]">
              {history && history.length > 0
                ? "Nothing of that kind yet."
                : `Nothing here yet. Points appear the moment you place an order, and you can use them from ${summary.min_points} points onwards.`}
            </p>
          )
        )}
      </div>
    </section>
  )
}
