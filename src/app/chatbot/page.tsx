"use client"

/**
 * ============================================================
 * KUDLZ — CHATBOT
 * ============================================================
 *
 * Full-page view of the storefront chat. The conversation itself — state,
 * POST /store/chatbot, product cards and composer — is shared with the
 * floating panel: context/ChatContext holds the messages and
 * components/chat/ChatConversation renders them, so this page and the panel
 * show the same conversation. No streaming, no persistence across reloads --
 * refreshing starts a new conversation.
 *
 * Styling follows the storefront's warm KUDLZ theme (globals.css: --kudlz-*
 * colours, .kudlz-heading, .kudlz-container, .kudlz-button-primary) and the
 * contact page's hero layout, rather than a separate look of its own.
 *
 * See docs/basic-chatbot-poc.md and docs/chatbot-ai-integration.md for what
 * the bot can and can't answer.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Link from "next/link"
import { notFound } from "next/navigation"

import ChatConversation, { BotAvatar } from "@/components/chat/ChatConversation"
import { ChevronRight } from "@/components/icons"

export default function ChatbotPage() {
  const t = usePageCopy("chat")
  const name = t("chat.name", "Teddy")
  const title = t("chat.title", "Teddy → AI pet assistant")
  const ask = t("chat.ask", "Ask {name}").replace("{name}", name)
  return (
    <div className="bg-kudlz-bg text-[#252672]">
      {/* ======================================================
          HERO — same structure as the contact page
         ====================================================== */}
      <section className="border-b border-[#e6e7ef] bg-kudlz-bg">
        <div className="kudlz-container py-4 md:py-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-2 flex items-center gap-1.5 text-[12px] text-[#7e7fab] md:mb-3"
          >
            <Link href="/" className="transition-colors hover:text-kudlz-primary">
              {t("chat.home", "Home")}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-[#3c3e81]">{ask}</span>
          </nav>

          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7475a5]">
            {ask}
          </p>

          <h1 className="kudlz-heading mt-1.5 text-[26px] leading-[1.05] sm:text-[32px] md:text-[36px]">
            {title}
          </h1>

          <p className="mt-2 max-w-[620px] text-[14.5px] leading-6 text-[#444586] md:text-[16px]">
            {t("chat.intro", "A small product Q&A bot — listings, prices, availability, and dog/cat products, backed by real catalogue data.")}
          </p>
        </div>
      </section>

      {/* ======================================================
          CHAT PANEL
          Bottom padding on mobile clears the fixed TabBar.
         ====================================================== */}
      <section className="kudlz-container pb-24 pt-4 md:pb-12 md:pt-6">
        {/*
          Height: a share of the viewport (~72% on desktop, less on mobile to
          leave room for the fixed TabBar and the cookie-settings button). The
          header and composer keep their size; only the conversation grows and
          scrolls inside. The minimum never exceeds the viewport, so short
          screens (small laptops, landscape phones) don't overflow.
        */}
        <div
          data-chat-panel
          data-chat-page
          className="
            mx-auto flex w-full max-w-[880px] flex-col overflow-hidden
            rounded-[20px] border border-kudlz-border bg-white
            shadow-[0_8px_30px_rgba(26,28,107,0.05)]
            h-[calc(68dvh-env(safe-area-inset-bottom))] min-h-[min(380px,80dvh)] max-h-[760px]
            md:h-[72dvh] md:min-h-[min(440px,85dvh)] md:max-h-[920px]
          "
        >
          {/* Panel header */}
          <div className="flex items-center gap-3 border-b border-kudlz-divider px-4 py-3 md:px-5">
            <BotAvatar />
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-kudlz-primary">
                {title}
              </p>
            </div>
          </div>

          <ChatConversation />
        </div>
      </section>
    </div>
  )
}
