"use client"

// h1-check: expected 2 (the signed-out prompt and the signed-in support form
// are separate returns and never render together)

import Link from "next/link"
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react"

import AccountLayout from "@/components/account/AccountLayout"
import Spinner from "@/components/Spinner"
import {
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  Headphones,
  Mail,
  RefreshCw,
} from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { EmailLink } from "@/lib/emailLinks"
import {
  createSupportTicket,
  getMySupportTicket,
  getMySupportTickets,
  replyToSupportTicket,
  type SupportPriority,
  type SupportTicket,
  type SupportType,
} from "@/lib/api"

const TYPES: SupportType[] = [
  "Order",
  "Payment",
  "Refund",
  "Return",
  "Delivery",
  "Product",
  "Booking",
  "Provider",
  "Account",
  "Technical",
  "General",
  "Other",
]

const PRIORITIES: SupportPriority[] = ["Low", "Medium", "High", "Urgent"]

const formatDate = (value?: string) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

const statusClass = (status: SupportTicket["status"]) => {
  switch (status) {
    case "Resolved":
    case "Closed":
      return "bg-[#fff3e6] text-[#4b4d70]"
    case "In Progress":
      return "bg-[#fff3e6] text-[#4b4d70]"
    case "Waiting for Customer":
      return "bg-[#fff3e6] text-[#595a93]"
    default:
      return "bg-kudlz-surface text-[#464887]"
  }
}

export default function SupportPage() {
  const { user, isLoading } = useAuth()

  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(false)
  const [ticketsLoaded, setTicketsLoaded] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [details, setDetails] = useState<Record<string, SupportTicket>>({})
  const [detailLoading, setDetailLoading] = useState<string | null>(null)
  const [replies, setReplies] = useState<Record<string, string>>({})
  const [replyingId, setReplyingId] = useState<string | null>(null)

  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [type, setType] = useState<SupportType>("General")
  const [priority, setPriority] = useState<SupportPriority>("Medium")
  const [orderId, setOrderId] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const customerName = useMemo(() => {
    if (!user) return ""
    const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim()
    return name || user.email || "Customer"
  }, [user])

  const loadTickets = useCallback(async () => {
    if (!user) return
    setTicketsLoading(true)
    setError("")
    try {
      const rows = await getMySupportTickets()
      setTickets(rows)
      setDetails({})
      setTicketsLoaded(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load support tickets.")
    } finally {
      setTicketsLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) void loadTickets()
    else {
      setTickets([])
      setTicketsLoaded(false)
      setDetails({})
    }
  }, [user, loadTickets])

  const toggleTicket = async (ticket: SupportTicket) => {
    if (expandedId === ticket.id) {
      setExpandedId(null)
      return
    }

    setExpandedId(ticket.id)

    setDetailLoading(ticket.id)
    try {
      const full = await getMySupportTicket(ticket.id)
      setDetails((current) => ({ ...current, [ticket.id]: full }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load ticket details.")
    } finally {
      setDetailLoading(null)
    }
  }

  const submitReply = async (event: FormEvent<HTMLFormElement>, ticketId: string) => {
    event.preventDefault()
    const text = (replies[ticketId] || "").trim()
    if (!text || replyingId) return
    setReplyingId(ticketId)
    setError("")
    try {
      const message = await replyToSupportTicket(ticketId, text)
      setDetails((current) => {
        const ticket = current[ticketId]
        return ticket ? { ...current, [ticketId]: { ...ticket, messages: [...(ticket.messages || []), message] } } : current
      })
      setReplies((current) => ({ ...current, [ticketId]: "" }))
      setSuccess("Your reply has been sent to KUDLZ Support.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send your reply.")
    } finally {
      setReplyingId(null)
    }
  }

  const submitTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return

    setError("")
    setSuccess("")

    const cleanSubject = subject.trim()
    const cleanDescription = description.trim()

    if (!cleanSubject || !cleanDescription) {
      setError("Please enter a subject and describe how we can help.")
      return
    }

    setSubmitting(true)
    try {
      const created = await createSupportTicket({
        subject: cleanSubject,
        description: cleanDescription,
        type,
        priority,
        channel: "Web",
        customer: {
          name: customerName,
          email: user.email,
          phone: user.phone,
        },
        orderId: orderId.trim() || undefined,
      })

      setTickets((current) => [created, ...current])
      setTicketsLoaded(true)
      setSubject("")
      setDescription("")
      setType("General")
      setPriority("Medium")
      setOrderId("")
      setSuccess(`Support ticket ${created.ticketNumber} has been created successfully.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create support ticket.")
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!user) {
    return (
      <AccountLayout>
        <div className="rounded-[32px] border border-kudlz-border bg-white p-8 text-center">
          <Headphones className="mx-auto h-9 w-9 text-[#00025a]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-3xl font-bold text-kudlz-primary">
            Customer Support
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#4b4d70]">
            Sign in to raise a support request and track your existing tickets.
          </p>
          <Link
            href="/login?next=/support"
            className="mt-6 inline-flex rounded-xl bg-[#00025a] px-6 py-3 text-sm font-bold text-white"
          >
            Sign In
          </Link>
        </div>
      </AccountLayout>
    )
  }

  return (
    <AccountLayout name={customerName} email={user.email}>
      <div className="space-y-6">
        <header className="account-page-head">
          <p className="tag">
            Help & Support
          </p>
          <h1 className="account-support-title">
            Customer Support<span className="text-[#ff7b00]">.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4b4d70]">
            Raise a request, track its status, and talk to KUDLZ Support here.
          </p>
        </header>

        {error && (
          <div className="rounded-xl border border-[#cfcfe0] bg-[#fff3e6] px-4 py-3 text-sm text-[#9d3f2b]">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-[#d7d7e5] bg-[#fff3e6] px-4 py-3 text-sm text-[#4b4d70]">
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <section className="rounded-[32px] border border-kudlz-border bg-white p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-kudlz-surface">
              <Mail className="h-5 w-5 text-[#4b4d70]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-kudlz-primary">Raise a new request</h2>
              <p className="text-xs text-[#4b4d70]">We’ll keep the ticket linked to your account.</p>
            </div>
          </div>

          <form onSubmit={submitTicket} className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-sm font-semibold text-[#4b4d70]">
                Issue type
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as SupportType)}
                  className="mt-1.5 w-full rounded-xl border border-[#d2d3e2] bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#565792]"
                >
                  {TYPES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-[#4b4d70]">
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as SupportPriority)}
                  className="mt-1.5 w-full rounded-xl border border-[#d2d3e2] bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#565792]"
                >
                  {PRIORITIES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm font-semibold text-[#4b4d70]">
              Subject
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={180}
                placeholder="Example: I need help with my order"
                className="mt-1.5 w-full rounded-xl border border-[#d2d3e2] bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#565792]"
              />
            </label>

            <label className="block text-sm font-semibold text-[#4b4d70]">
              Order ID <span className="font-normal text-[#8e8fb6]">(optional)</span>
              <input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="order_..."
                className="mt-1.5 w-full rounded-xl border border-[#d2d3e2] bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#565792]"
              />
            </label>

            <label className="block text-sm font-semibold text-[#4b4d70]">
              Tell us what happened
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                maxLength={5000}
                placeholder="Include the details that will help our support team resolve this quickly."
                className="mt-1.5 w-full resize-y rounded-xl border border-[#d2d3e2] bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#565792]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-[150px] items-center justify-center rounded-xl bg-[#00025a] px-5 py-3 text-sm font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Submit Request"}
            </button>
          </form>
        </section>

        <section className="rounded-[32px] border border-kudlz-border bg-white p-5 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-kudlz-primary">Your support tickets</h2>
              <p className="mt-1 text-xs text-[#4b4d70]">Open a ticket to see the conversation and latest status.</p>
            </div>
            <button
              type="button"
              onClick={() => void loadTickets()}
              disabled={ticketsLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#d2d3e2] px-3 py-2 text-xs font-semibold text-[#00025a] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${ticketsLoading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {ticketsLoading && tickets.length === 0 ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : !ticketsLoaded && error ? null : tickets.length === 0 ? (
            <div className="mt-5 rounded-xl bg-[#fff3e6] px-5 py-8 text-center text-sm text-[#4b4d70]">
              You haven’t raised any support tickets yet.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#e5e5ee] overflow-hidden rounded-xl border border-kudlz-border">
              {tickets.map((ticket) => {
                const expanded = expandedId === ticket.id
                const full = details[ticket.id]
                return (
                  <div key={ticket.id} className="bg-white">
                    <button
                      type="button"
                      onClick={() => void toggleTicket(ticket)}
                      className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-[#fff3e6]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#4b4d70]">{ticket.ticketNumber}</span>
                          <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${statusClass(ticket.status)}`}>
                            {ticket.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-[#00025a]">{ticket.subject}</p>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#8a8bb4]">
                          <span>{ticket.type}</span>
                          <span>{ticket.priority} priority</span>
                          <span>{formatDate(ticket.createdAt)}</span>
                        </div>
                      </div>
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#4b4d70]" aria-hidden="true" />
                      )}
                    </button>

                    {expanded && (
                      <div className="border-t border-[#e8e9f0] bg-[#fff3e6] px-4 py-4">
                        {detailLoading === ticket.id ? (
                          <div className="flex justify-center py-4"><Spinner /></div>
                        ) : (
                          <div className="space-y-4">
                            <p className="text-sm leading-6 text-[#585993]">{ticket.description}</p>

                            {full?.messages && full.messages.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wide text-[#4b4d70]">Conversation</p>
                                {full.messages.map((message) => {
                                  const admin = message.senderType.toLowerCase() === "admin"
                                  return (
                                    <div
                                      key={message.id}
                                      className={`max-w-[90%] rounded-xl px-3.5 py-3 text-sm ${
                                        admin
                                          ? "bg-[#00025a] text-white"
                                          : "ml-auto border border-[#d9d9e6] bg-white text-[#4b4d70]"
                                      }`}
                                    >
                                      <div className={`mb-1 flex items-center gap-2 text-[11px] font-semibold ${admin ? "text-[#dddde9]" : "text-[#8a8bb4]"}`}>
                                        <span>{admin ? "KUDLZ Support" : "You"}</span>
                                        <span>•</span>
                                        <span>{formatDate(message.sentAt || message.createdAt)}</span>
                                      </div>
                                      <p className="whitespace-pre-wrap leading-5">{message.message}</p>
                                    </div>
                                  )
                                })}
                              </div>
                            )}

                            {full && full.status !== "Resolved" && full.status !== "Closed" && (
                              <form onSubmit={(event) => void submitReply(event, ticket.id)} className="space-y-2">
                                <label htmlFor={`reply-${ticket.id}`} className="text-sm font-semibold text-[#4b4d70]">Reply to support</label>
                                <textarea id={`reply-${ticket.id}`} required maxLength={10000} rows={3}
                                  value={replies[ticket.id] || ""}
                                  onChange={(event) => setReplies((current) => ({ ...current, [ticket.id]: event.target.value }))}
                                  className="w-full rounded-xl border border-[#d9d9e6] bg-white p-3 text-sm"
                                />
                                <button type="submit" disabled={replyingId !== null || !(replies[ticket.id] || "").trim()}
                                  className="rounded-xl bg-[#00025a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                                  {replyingId === ticket.id ? "Sending…" : "Send reply"}
                                </button>
                              </form>
                            )}

                            {ticket.status === "Waiting for Customer" && (
                              <div className="flex items-center gap-2 rounded-lg bg-[#fff3e6] px-3 py-2 text-xs text-[#595a93]">
                                <Clock className="h-4 w-4" aria-hidden="true" />
                                Our support team is waiting for additional information from you.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <div className="rounded-[18px] border border-kudlz-border bg-[#fff3e6] px-5 py-4 text-sm text-[#4c4d8b]">
          You can also reach KUDLZ Support by email at{" "}
          <EmailLink email="support@kudlz.pet" className="font-bold text-[#00025a] hover:underline" />
          .
        </div>
      </div>
    </AccountLayout>
  )
}
