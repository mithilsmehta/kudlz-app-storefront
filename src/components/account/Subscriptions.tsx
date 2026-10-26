"use client"

/**
 * My Subscriptions — the customer's Subscribe & Save standing orders.
 *
 * Every figure here comes from the backend (GET /store/customers/me/subscriptions),
 * which also decides every rule: which actions are allowed from which status,
 * the change deadline, the retry schedule. This component only shows those and
 * sends the customer's choices back; a refused action comes back with a message
 * that is shown as-is.
 *
 * States worth knowing:
 *   - renewal in progress: the debit has been requested and the bank has not
 *     confirmed it yet. Changes are locked (the backend refuses them too) —
 *     cancelling still works and the in-flight order still ships.
 *   - retry: an earlier attempt's payment failed; shows which attempt is next
 *     and when.
 *   - payment_failed: on hold until the customer re-authorises auto-pay in
 *     Razorpay Checkout (a ₹1 authorisation, refunded straight away).
 */

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { CalendarDays, Clock, CreditCard, RefreshCw, Smartphone } from "@/components/icons"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorBanner from "@/components/ErrorBanner"
import ProductImage from "@/components/ProductImage"
import Spinner from "@/components/Spinner"
import SuccessBanner from "@/components/SuccessBanner"
import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import {
  cancelMySubscription,
  getSubscriptionPlans,
  listMySubscriptions,
  pauseMySubscription,
  resumeMySubscription,
  skipMySubscription,
  startSubscriptionPaymentUpdate,
  updateMySubscription,
  verifySubscriptionPaymentUpdate,
  type SubscriptionOccurrenceView,
  type SubscriptionPlan,
  type SubscriptionView,
} from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { openRazorpayCheckout } from "@/lib/razorpay"
import { formatIstDate, formatIstDeadline, paymentMethodLabel, frequencyLabel, frequencyPeriod } from "@/lib/subscriptions"

type Feedback = { kind: "success" | "error"; message: string }

const STATUS_BADGE: Record<SubscriptionView["status"], { label: string; className: string }> = {
  active: { label: "Active", className: "bg-[#fff3e6] text-[#494b89]" },
  paused: { label: "Paused", className: "bg-[#fff3e6] text-[#6e6fa1]" },
  payment_failed: { label: "Payment needed", className: "bg-[#fff3e6] text-[#a64d43]" },
  cancelled: { label: "Cancelled", className: "bg-[#fff3e6] text-[#4b4d70]" },
}

const OCCURRENCE_LABEL: Record<SubscriptionOccurrenceView["status"], string> = {
  pending: "Scheduled",
  processing: "Processing",
  payment_pending: "Payment requested",
  succeeded: "Ordered",
  failed: "Not placed",
  skipped: "Skipped",
  cancelled: "Cancelled",
}

export default function Subscriptions() {
  const { activePet } = useActivePet()
  const [subscriptions, setSubscriptions] = useState<SubscriptionView[] | null>(null)
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const [subs, loadedPlans] = await Promise.all([listMySubscriptions(), getSubscriptionPlans()])
      setSubscriptions(subs)
      setPlans(loadedPlans)
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load your subscriptions.")
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const replace = (updated: SubscriptionView) =>
    setSubscriptions((current) => current?.map((s) => (s.id === updated.id ? updated : s)) ?? current)

  if (loadError) {
    return (
      <div>
        <ErrorBanner message={loadError} />
        <button type="button" onClick={() => void load()} className="kudlz-button-secondary mt-4">
          Try again
        </button>
      </div>
    )
  }

  if (!subscriptions) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="h-7 w-7 text-[var(--kudlz-green)]" label="Loading subscriptions" />
      </div>
    )
  }

  if (subscriptions.length === 0) {
    return (
      <div className="pf-subscriptions-empty">
        <div className="pf-subscriptions-copy">
          <span className="tag">A happy little routine</span>
          <h3>Their favourites.<br />Right on time<span>.</span></h3>
          <p>No subscriptions yet. Choose Subscribe &amp; Save on an eligible product page, and manage your recurring deliveries here.</p>
          <Link href="/products" className="btn navy">Find their favourites<RefreshCw className="ico" aria-hidden="true" /></Link>
          <span className="pf-subscriptions-note">Good food. One less thing to remember.</span>
        </div>
        <div className="pf-subscriptions-portrait">
          <img src={activePet?.avatar_url || (activePet?.type === "cat" ? "/profile-design/photos/tabby-cat-navy.webp" : "/profile-design/photos/indie-dog-orange.webp")} alt={activePet?.name || "A happy companion"} width={320} height={380} />
          <span><RefreshCw aria-hidden="true" />{activePet?.name ? `For ${activePet.name}'s everyday` : "For their everyday"}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* AccountSubPage's ScreenHeader already renders "Subscriptions" as the page's h1. */}
      <h2 className="kudlz-heading text-[22px] md:text-[26px]">My Subscriptions</h2>
      {subscriptions.map((subscription) => (
        <SubscriptionCard key={subscription.id} subscription={subscription} plans={plans} onChange={replace} />
      ))}
    </div>
  )
}

function SubscriptionCard({
  subscription,
  plans,
  onChange,
}: {
  subscription: SubscriptionView
  plans: SubscriptionPlan[]
  onChange: (updated: SubscriptionView) => void
}) {
  const { user } = useAuth()
  const [busy, setBusy] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [confirming, setConfirming] = useState<"cancel" | "skip" | null>(null)
  const [editingFrequency, setEditingFrequency] = useState(false)
  const [frequency, setFrequency] = useState(subscription.frequency_days)
  const [reauthMethod, setReauthMethod] = useState<"upi" | "card">(
    subscription.payment_method.type === "card" ? "card" : "upi"
  )

  const { status } = subscription
  const inProgress = subscription.renewal_in_progress
  const canChange = status === "active" && !inProgress
  const badge = STATUS_BADGE[status]

  /** Runs an action, shows its outcome in place, and swaps in the returned subscription. */
  const run = async (
    key: string,
    action: () => Promise<{ subscription: SubscriptionView; message?: string }>,
    success: string
  ) => {
    setBusy(key)
    setFeedback(null)
    try {
      const result = await action()
      onChange(result.subscription)
      setFeedback({ kind: "success", message: result.message ?? success })
      return true
    } catch (e) {
      setFeedback({ kind: "error", message: e instanceof Error ? e.message : "Something went wrong. Please try again." })
      return false
    } finally {
      setBusy(null)
    }
  }

  const reauthorise = async () => {
    setBusy("reauth")
    setFeedback(null)
    try {
      const { checkout } = await startSubscriptionPaymentUpdate(subscription.id, reauthMethod)
      const handshake = await openRazorpayCheckout({
        keyId: checkout.key_id,
        orderId: checkout.razorpay_order_id,
        amountInPaise: checkout.amount,
        currency: checkout.currency,
        storeName: "KUDLZ Pet Store",
        description: "Set up auto-pay for your subscription (₹1, refunded)",
        customer: {
          name: [user?.first_name, user?.last_name].filter(Boolean).join(" "),
          email: user?.email,
          contact: user?.phone ?? undefined,
        },
        recurring: { customerId: checkout.razorpay_customer_id, method: checkout.method },
      })
      const result = await verifySubscriptionPaymentUpdate(subscription.id, handshake)
      onChange(result.subscription)
      setFeedback({ kind: "success", message: result.message ?? "Your payment method is updated." })
    } catch (e) {
      setFeedback({ kind: "error", message: e instanceof Error ? e.message : "Could not update your payment method." })
    } finally {
      setBusy(null)
    }
  }

  const plan = plans.find((p) => p.frequency_days === frequency)

  return (
    <article data-account-card className="rounded-[28px] border border-[var(--kudlz-border)] bg-white p-4 sm:p-5">
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[14px] font-bold text-kudlz-primary">
          <RefreshCw className="h-4 w-4 text-kudlz-coral" aria-hidden="true" />
          {frequencyLabel(subscription.frequency_days)} · Save {subscription.discount_percent}%
        </p>
        <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${badge.className}`}>{badge.label}</span>
      </div>

      {/* ---------- ITEMS ---------- */}
      <ul className="mt-4 space-y-3">
        {subscription.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[#fff3e6]">
              <ProductImage src={item.thumbnail} alt={item.product_title} sizes="56px" iconClassName="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold leading-5 text-kudlz-primary">{item.product_title}</span>
              {item.variant_title && item.variant_title !== "Default Variant" && (
                <span className="block text-[12.5px] text-[#4b4d70]">{item.variant_title}</span>
              )}
              <span className="block text-[12.5px] text-[#4b4d70]">Quantity: {item.quantity}</span>
            </span>
            {canChange && (
              <select
                aria-label={`Quantity of ${item.product_title}`}
                value={item.quantity}
                disabled={busy !== null}
                onChange={(e) =>
                  void run(
                    `qty-${item.id}`,
                    () => updateMySubscription(subscription.id, { item: { id: item.id, quantity: Number(e.target.value) } }),
                    "Quantity updated."
                  )
                }
                className="rounded-[8px] border border-[#e3e4ed] bg-white px-2 py-1.5 text-[13px] font-semibold text-[#2f3179]"
              >
                {Array.from({ length: Math.max(10, item.quantity) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            )}
          </li>
        ))}
      </ul>

      {/* ---------- SCHEDULE ---------- */}
      <div className="mt-4 space-y-1.5 rounded-[12px] bg-[#fff3e6] px-3.5 py-3 text-[13px]">
        {status === "cancelled" ? (
          <p className="text-[#4b4d70]">
            Cancelled {formatIstDate(subscription.cancelled_at)}
            {subscription.cancel_reason ? `: ${subscription.cancel_reason}` : ""}
          </p>
        ) : (
          <>
            {subscription.next_order_date && (
              <p className="flex items-center gap-2 text-kudlz-primary">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
                {status === "paused" ? "Paused · next order would be " : "Next order: "}
                <strong>{formatIstDate(subscription.next_order_date)}</strong>
              </p>
            )}
            {subscription.changes_allowed_until && (
              <p className="flex items-center gap-2 text-[#4b4d70]">
                <Clock className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
                Changes allowed until {formatIstDeadline(subscription.changes_allowed_until)}
              </p>
            )}
            <p className="flex items-center gap-2 text-[#4b4d70]">
              {subscription.payment_method.type === "card" ? (
                <CreditCard className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
              ) : (
                <Smartphone className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
              )}
              {paymentMethodLabel(subscription.payment_method.type)}
              {subscription.payment_method.status === "pending" && " · awaiting bank confirmation"}
            </p>
          </>
        )}
      </div>

      {/* ---------- IN PROGRESS / RETRY / ON HOLD ---------- */}
      {inProgress && (
        <p className="mt-3 rounded-[10px] border border-[#e2e2ec] bg-[#fff3e6] px-3.5 py-2.5 text-[12.5px] leading-5 text-[#595a93]">
          <strong>Your order is being processed.</strong> We&apos;ve requested the payment and are waiting for your bank
          to confirm it. Changes are paused until then.
        </p>
      )}

      {subscription.retry && (
        <p className="mt-3 rounded-[10px] border border-[#ff7b00] bg-[#fff3e6] px-3.5 py-2.5 text-[12.5px] leading-5 text-[#595a93]">
          <strong>
            Payment retry — attempt {subscription.retry.attempt_number} of 3
            {subscription.retry.next_attempt_at ? ` on ${formatIstDate(subscription.retry.next_attempt_at)}` : ""}.
          </strong>{" "}
          {subscription.retry.previous_failure ?? "The last payment didn't go through."} Please make sure your auto-pay is
          active and has enough balance.
        </p>
      )}

      {status === "payment_failed" && (
        <div className="mt-3 rounded-[12px] border border-[#d8d9e6] bg-[#fff3e6] p-3.5">
          <p className="text-[13px] font-bold text-[#a64d43]">Your subscription is on hold</p>
          <p className="mt-1 text-[12.5px] leading-5 text-[#5a5b94]">
            {subscription.payment_method.status === "pending"
              ? "Your new payment method is set up; we're waiting for your bank to confirm it. Your subscription restarts as soon as it does."
              : "We couldn't collect payment for your last order. Set up auto-pay again to restart deliveries. You'll authorise ₹1, which is refunded straight away."}
          </p>
          {subscription.payment_method.status !== "pending" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                aria-label="Payment method"
                value={reauthMethod}
                onChange={(e) => setReauthMethod(e.target.value === "card" ? "card" : "upi")}
                className="rounded-[8px] border border-[#e3e4ed] bg-white px-2.5 py-2 text-[13px] font-semibold text-[#2f3179]"
              >
                <option value="upi">UPI Autopay</option>
                <option value="card">Card</option>
              </select>
              <button
                type="button"
                onClick={() => void reauthorise()}
                disabled={busy !== null}
                className="kudlz-button-primary !min-h-[40px] gap-2"
              >
                {busy === "reauth" && <Spinner className="h-4 w-4 text-white" label="Opening payment" />}
                Update payment method
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---------- FEEDBACK ---------- */}
      {feedback?.kind === "success" && <SuccessBanner message={feedback.message} />}
      {feedback?.kind === "error" && <ErrorBanner message={feedback.message} />}

      {/* ---------- CHANGE FREQUENCY ---------- */}
      {editingFrequency && (status === "active" || status === "paused") && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <select
            aria-label="Delivery frequency"
            value={frequency}
            onChange={(e) => setFrequency(Number(e.target.value))}
            className="rounded-[8px] border border-[#e3e4ed] bg-white px-2.5 py-2 text-[13px] font-semibold text-[#2f3179]"
          >
            {plans.map((p) => (
              <option key={p.frequency_days} value={p.frequency_days}>
                {frequencyLabel(p.frequency_days)} — save {p.discount_percent}%
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy !== null || frequency === subscription.frequency_days}
            onClick={async () => {
              const ok = await run(
                "frequency",
                () => updateMySubscription(subscription.id, { frequency_days: frequency }),
                `Updated: every ${frequencyPeriod(frequency)}${plan ? `, saving ${plan.discount_percent}%` : ""}.`
              )
              if (ok) setEditingFrequency(false)
            }}
            className="kudlz-button-primary !min-h-[40px]"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setFrequency(subscription.frequency_days)
              setEditingFrequency(false)
            }}
            className="text-[12.5px] text-[#4b4d70] underline underline-offset-2"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ---------- ACTIONS ---------- */}
      {status !== "cancelled" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {status === "active" && (
            <>
              {!editingFrequency && (
                <ActionButton disabled={!canChange || busy !== null} onClick={() => setEditingFrequency(true)}>
                  Change frequency
                </ActionButton>
              )}
              <ActionButton disabled={!canChange || busy !== null} onClick={() => setConfirming("skip")}>
                Skip next order
              </ActionButton>
              <ActionButton
                disabled={!canChange || busy !== null}
                busy={busy === "pause"}
                onClick={() => void run("pause", () => pauseMySubscription(subscription.id), "Your subscription is paused. No orders will be placed until you resume.")}
              >
                Pause
              </ActionButton>
            </>
          )}
          {status === "paused" && (
            <>
              <ActionButton
                disabled={busy !== null}
                busy={busy === "resume"}
                onClick={() => void run("resume", () => resumeMySubscription(subscription.id), "Your subscription is active again.")}
              >
                Resume
              </ActionButton>
              {/* Allowed while paused too, so a customer can pick a new rhythm before resuming. */}
              {!editingFrequency && (
                <ActionButton disabled={inProgress || busy !== null} onClick={() => setEditingFrequency(true)}>
                  Change frequency
                </ActionButton>
              )}
            </>
          )}
          <ActionButton destructive disabled={busy !== null} busy={busy === "cancel"} onClick={() => setConfirming("cancel")}>
            Cancel subscription
          </ActionButton>
        </div>
      )}

      {/* ---------- HISTORY ---------- */}
      {subscription.recent_occurrences.length > 0 && (
        <details className="mt-4 border-t border-[#f2f3f8] pt-3">
          <summary className="cursor-pointer text-[12.5px] font-bold text-[#4b4d70]">Order history</summary>
          <ul className="mt-2 space-y-2">
            {subscription.recent_occurrences.map((o) => (
              <li key={o.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[12.5px]">
                <span className="text-kudlz-primary">
                  {formatIstDate(o.scheduled_date)}
                  {o.attempt_number > 1 && <span className="text-[#4b4d70]"> · attempt {o.attempt_number}</span>}
                  {o.note && <span className="block text-[#4b4d70]">{o.note}</span>}
                </span>
                <span className="font-semibold text-[#4b4d70]">
                  {o.order_id ? (
                    <Link href={`/order/${o.order_id}`} className="text-[#7778a7] underline underline-offset-2">
                      {OCCURRENCE_LABEL[o.status]}
                      {o.amount !== null ? ` · ${formatCurrency(o.amount, subscription.currency_code)}` : ""}
                    </Link>
                  ) : (
                    OCCURRENCE_LABEL[o.status]
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={confirming === "skip"}
        title="Skip your next order?"
        message={`The order on ${formatIstDate(subscription.next_order_date)} won't be placed. Your subscription continues after that, every ${frequencyPeriod(subscription.frequency_days)}.`}
        confirmLabel="Skip order"
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null)
          void run("skip", () => skipMySubscription(subscription.id), "Your next order is skipped.")
        }}
      />
      <ConfirmDialog
        open={confirming === "cancel"}
        title="Cancel this subscription?"
        message={
          inProgress
            ? "No further orders will be placed. Your current order is already being processed and will still ship."
            : "No further orders will be placed, and your auto-pay for this subscription will be stopped."
        }
        confirmLabel="Cancel subscription"
        cancelLabel="Keep it"
        destructive
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null)
          void run("cancel", () => cancelMySubscription(subscription.id), "Your subscription is cancelled.")
        }}
      />
    </article>
  )
}

function ActionButton({
  children,
  onClick,
  disabled,
  busy,
  destructive,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  busy?: boolean
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[38px] items-center gap-2 rounded-[10px] border px-3.5 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        destructive
          ? "border-[#d9dae7] bg-white text-[#a64d43] hover:bg-[#fff3e6]"
          : "border-[var(--kudlz-border)] bg-white text-kudlz-primary hover:bg-[#fff3e6]"
      }`}
    >
      {busy && <Spinner className="h-3.5 w-3.5" label="Working" />}
      {children}
    </button>
  )
}
