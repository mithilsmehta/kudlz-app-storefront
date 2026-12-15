"use client"

/**
 * ============================================================
 * KUDLZ — CHAT CONVERSATION (message list + composer)
 * ============================================================
 *
 * The one chat UI, rendered by both the floating panel (ChatWidget) and the
 * /chatbot page, over the shared conversation in context/ChatContext. Moved
 * here from app/chatbot/page.tsx; the markup and styling are that page's,
 * with a `compact` variant for the narrow panel.
 *
 * Layout contract: the parent is a flex column with a fixed height. This
 * renders two children — the conversation (flex-1, the only scrolling area)
 * and the composer (fixed at the bottom).
 *
 * Product results: the chatbot reply carries id, title, handle and price.
 * Thumbnails are resolved from the same Medusa products by ChatContext. Name,
 * price and link always come from the chatbot reply; a missing image falls
 * back to ProductImage's placeholder.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import { useEffect, useLayoutEffect, useRef } from "react"

import ProductImage from "@/components/ProductImage"
import {
  AlertCircle,
  ChevronRight,
  Loader2,
  PawPrint,
  Send,
} from "@/components/icons"
import { formatINR } from "@/lib/formatINR"
import type { ChatbotProductRef } from "@/lib/api"
import { useChat, type ChatMessage } from "@/context/ChatContext"

/** Starter prompts shown until the first message is sent. They are plain
 *  messages — the same thing a shopper could type. */
const SUGGESTIONS: [string, string][] = [
  ["chat.suggestion-1", "What should I feed my 2-month-old kitten?"],
  ["chat.suggestion-2", "How often should I bathe my dog?"],
  ["chat.suggestion-3", "Show me cat food under ₹500"],
  ["chat.suggestion-4", "Help"],
]

/**
 * The reply text lists matched products as "• <title>" lines, which the
 * product cards below the bubble already show (with price and link). Drop
 * exactly those lines so each product appears once; any other line —
 * including the help message's bullets — is kept as written.
 */
const textWithoutProductLines = (message: ChatMessage): string => {
  if (!message.products?.length) return message.text
  const titles = new Set(message.products.map((p) => `• ${p.title}`))
  return message.text
    .split("\n")
    .filter((line) => !titles.has(line.trim()))
    .join("\n")
    .trim()
}

export function BotAvatar() {
  return (
    <span
      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-kudlz-surface text-[#414284]"
      aria-hidden="true"
    >
      <PawPrint className="h-4 w-4" />
    </span>
  )
}

function ProductResults({
  products,
  thumbnails,
  soldOut,
  compact,
  onNavigate,
}: {
  products: ChatbotProductRef[]
  thumbnails: Record<string, string | null>
  soldOut: Record<string, boolean>
  compact: boolean
  onNavigate?: () => void
}) {
  const t = usePageCopy("chat")
  return (
    <ul
      className={`mt-2.5 grid gap-2 ${compact ? "" : "sm:grid-cols-2"}`}
      aria-label={t("chat.matching-products", "Matching products")}
    >
      {products.map((p) => (
        <li key={p.id} className="min-w-0">
          <Link
            href={`/product/${p.handle || p.id}`}
            onClick={onNavigate}
            className="
              group flex h-full items-center gap-3
              rounded-[14px] border border-kudlz-border bg-white p-2.5
              transition-[border-color,box-shadow] duration-200
              hover:border-[#c4c5d9] hover:shadow-[0_6px_18px_rgba(26,28,107,0.08)]
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary/25
            "
          >
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[#f2f3f8]">
              <ProductImage
                src={thumbnails[p.id]}
                alt={p.title}
                sizes="56px"
                iconClassName="h-5 w-5"
              />
            </span>

            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[14px] font-semibold leading-[1.35] text-[#252672] group-hover:text-kudlz-primary">
                {p.title}
              </span>
              {(p.price != null || soldOut[p.id]) && (
                <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  {p.price != null && (
                    <span className="text-[14px] font-bold text-kudlz-primary">
                      {formatINR(p.price)}
                    </span>
                  )}
                  {soldOut[p.id] && (
                    <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#7e7fab]">
                      {t("chat.out-of-stock", "Out of stock")}
                    </span>
                  )}
                </span>
              )}
            </span>

            <ChevronRight
              className="h-4 w-4 shrink-0 text-[#a4a5c4] transition-transform group-hover:translate-x-0.5 group-hover:text-kudlz-primary"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function ChatConversation({
  compact = false,
  autoFocus = false,
  onNavigate,
}: {
  /** Narrow layout for the floating panel: one card per row, tighter padding. */
  compact?: boolean
  /** Focus the message field on mount (the panel opening). */
  autoFocus?: boolean
  /** Called when a product card is followed, e.g. so the panel can close. */
  onNavigate?: () => void
}) {
  const t = usePageCopy("chat")
  const name = t("chat.name", "Teddy")
  const { messages, input, setInput, loading, error, thumbnails, soldOut, send } = useChat()
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const wasLoading = useRef(loading)

  // Opening (or reopening) lands on the latest message, without animation.
  useLayoutEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [])

  // New messages, the typing indicator and late-arriving thumbnails all grow
  // the list; follow them.
  useEffect(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      })
    })
  }, [messages.length, loading, error])

  // Back in the field once a reply lands (it is disabled while sending).
  useEffect(() => {
    if (wasLoading.current && !loading) {
      requestAnimationFrame(() => inputRef.current?.focus())
    }
    wasLoading.current = loading
  }, [loading])

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const showSuggestions = messages.length === 1 && !loading
  const pad = compact ? "px-3 sm:px-4" : "px-3 sm:px-5"

  return (
    <>
      {/* Conversation — the panel's one scrolling area */}
      <div
        ref={listRef}
        data-chat-scroll="conversation"
        className={`min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-kudlz-bg py-4 ${pad} ${compact ? "" : "md:py-5"}`}
        aria-live="polite"
        aria-busy={loading}
      >
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} data-chat-role="user" className="flex justify-end">
              <div className={`max-w-[85%] whitespace-pre-line break-words rounded-[18px] rounded-br-[6px] bg-kudlz-primary px-4 py-2.5 text-[15px] leading-6 text-white [overflow-wrap:anywhere] ${compact ? "" : "sm:max-w-[75%]"}`}>
                {m.text}
              </div>
            </div>
          ) : (
            <div key={i} data-chat-role="bot" className="flex items-start gap-2.5">
              <BotAvatar />
              <div className="min-w-0 flex-1">
                {(i === 0 ? t("chat.greeting", "Hi! I'm Teddy. Ask me about your dog's or cat's feeding, grooming, behavior or health, or ask me to find products from our catalogue.") : textWithoutProductLines(m)) && (
                  <div className={`inline-block max-w-full whitespace-pre-line break-words rounded-[18px] rounded-tl-[6px] border border-kudlz-divider bg-kudlz-bg px-4 py-2.5 text-[15px] leading-6 text-[#252672] [overflow-wrap:anywhere] ${compact ? "" : "sm:max-w-[85%]"}`}>
                    {i === 0 ? t("chat.greeting", "Hi! I'm Teddy. Ask me about your dog's or cat's feeding, grooming, behavior or health, or ask me to find products from our catalogue.") : textWithoutProductLines(m)}
                  </div>
                )}
                {m.products && m.products.length > 0 && (
                  <ProductResults
                    products={m.products}
                    thumbnails={thumbnails}
                    soldOut={soldOut}
                    compact={compact}
                    onNavigate={onNavigate}
                  />
                )}
              </div>
            </div>
          )
        )}

        {showSuggestions && (
          <div className="flex flex-wrap gap-2 pl-[42px]">
            {SUGGESTIONS.map(([key, text]) => t(key, text)).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-full border border-kudlz-border bg-white px-3.5 py-1.5 text-[13.5px] font-semibold text-kudlz-primary transition-colors hover:border-[#c4c5d9] hover:bg-[#f2f3f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary/25"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex items-start gap-2.5">
            <BotAvatar />
            <div
              className="flex items-center gap-1.5 rounded-[18px] rounded-tl-[6px] border border-kudlz-divider bg-kudlz-bg px-4 py-3.5"
              role="status"
            >
              <span className="sr-only">{t("chat.thinking", "{name} is thinking…").replace("{name}", name)}</span>
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="h-1.5 w-1.5 rounded-full bg-[#a4a5c4] motion-safe:animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer — stays at the bottom of the panel */}
      <div className={`shrink-0 border-t border-kudlz-divider bg-white py-3 ${pad} ${compact ? "" : "md:py-4"}`}>
        {error && (
          <p
            className="mb-2.5 flex items-start gap-2 rounded-[10px] border border-[#dadae7] bg-[#f2f3f8] px-3 py-2 text-[14px] leading-5 text-[#9b2c20]"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
          </p>
        )}

        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            // The backend refuses longer messages (MAX_MESSAGE_CHARS in
            // backend src/api/store/chatbot/route.ts).
            maxLength={1000}
            placeholder={t("chat.placeholder", "Ask about a product…")}
            aria-label={t("chat.message-label", "Message {name}").replace("{name}", name)}
            enterKeyHint="send"
            disabled={loading}
            className="min-w-0 flex-1 rounded-[10px] border border-kudlz-border bg-white px-4 py-2.5 text-[16px] text-[#252672] outline-none transition-colors placeholder:text-[#9c9dbf] focus:border-kudlz-primary focus:ring-2 focus:ring-kudlz-primary/10 disabled:cursor-not-allowed disabled:bg-[#f2f3f8] disabled:text-[#7e7fab] sm:text-[15px]"
          />
          <button
            type="button"
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="kudlz-button-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-kudlz-primary"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{loading ? t("chat.sending", "Sending…") : t("chat.send", "Send")}</span>
            <span className="sr-only sm:hidden">{loading ? t("chat.sending-short", "Sending") : t("chat.send", "Send")}</span>
          </button>
        </div>
      </div>
    </>
  )
}
