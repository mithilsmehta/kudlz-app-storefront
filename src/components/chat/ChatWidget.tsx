"use client"

/**
 * ============================================================
 * KUDLZ — FLOATING CHAT PANEL
 * ============================================================
 *
 * Mounted once in the root layout, so it is available on every storefront
 * page. Opened from ChatLauncher in the header; fixed to the bottom-right and
 * never navigates. The conversation lives in ChatContext, so closing the panel
 * (which unmounts it) and reopening it shows the same messages and draft.
 *
 * Sizing: about half the viewport on desktop (min(50vh, 480px) tall, up to
 * 420px wide). On phones it is a sheet above the fixed TabBar; when the
 * on-screen keyboard opens, it is lifted and shortened to the visual viewport
 * so the message field stays visible.
 *
 * Not rendered on /chatbot, which shows the same conversation full-size.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react"

import ChatConversation, { BotAvatar } from "@/components/chat/ChatConversation"
import { X } from "@/components/icons"
import { useChat } from "@/context/ChatContext"

export const CHAT_PANEL_ID = "kudlz-chat-panel"
const TITLE_ID = "kudlz-chat-panel-title"
const MOBILE_QUERY = "(max-width: 767px)"

/** Lift and cap the panel to the visual viewport while a phone keyboard is up. */
function useKeyboardAvoidance(active: boolean): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>()

  useEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return

    const update = () => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop
      if (window.matchMedia(MOBILE_QUERY).matches && covered > 80) {
        setStyle({ bottom: covered + 8, height: viewport.height - 16, maxHeight: "none" })
      } else {
        setStyle(undefined)
      }
    }
    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    return () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
    }
  }, [active])

  return active ? style : undefined
}

export default function ChatWidget() {
  const t = usePageCopy("chat")
  const { isOpen, close } = useChat()
  const onChatPage = usePathname() === "/chatbot"
  const visible = isOpen && !onChatPage
  const panelRef = useRef<HTMLDivElement>(null)
  const keyboardStyle = useKeyboardAvoidance(visible)

  const closeAndReturnFocus = useCallback(() => {
    close()
    // Back to whichever launcher is showing (desktop header or mobile row).
    requestAnimationFrame(() => {
      const launcher = [...document.querySelectorAll<HTMLElement>("[data-chat-launcher]")].find(
        (el) => el.offsetParent !== null
      )
      launcher?.focus()
    })
  }, [close])

  // Escape closes while focus is in the panel.
  useEffect(() => {
    if (!visible) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && panelRef.current?.contains(document.activeElement)) {
        e.preventDefault()
        closeAndReturnFocus()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [visible, closeAndReturnFocus])

  if (!visible) return null

  // A product link on a phone would open behind a panel that covers the page.
  const closeOnMobile = () => {
    if (window.matchMedia(MOBILE_QUERY).matches) close()
  }

  return (
    <div
      ref={panelRef}
      id={CHAT_PANEL_ID}
      data-chat-widget
      role="dialog"
      aria-modal="false"
      aria-labelledby={TITLE_ID}
      style={keyboardStyle}
      className="
        fixed z-50 flex flex-col overflow-hidden
        rounded-[20px] border border-kudlz-border bg-white
        shadow-[0_18px_48px_-12px_rgba(26,28,107,0.28)]
        inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))]
        h-[min(70dvh,560px)] max-h-[calc(100dvh-6.5rem-env(safe-area-inset-bottom))]
        md:inset-x-auto md:bottom-6 md:right-6
        md:w-[min(420px,calc(100vw-3rem))] md:min-w-[320px]
        md:h-[min(50vh,480px)] md:min-h-[min(360px,calc(100dvh-3rem))] md:max-h-[calc(100dvh-3rem)]
      "
    >
      {/* Panel header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-kudlz-divider px-4 py-3">
        <BotAvatar />
        <div className="min-w-0 flex-1">
          <p id={TITLE_ID} className="text-[15px] font-bold text-kudlz-primary">
            {t("chat.title", "Teddy → AI pet assistant")}
          </p>
        </div>
        <button
          type="button"
          onClick={closeAndReturnFocus}
          aria-label={t("chat.close", "Close chat")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#606298] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary/25"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <ChatConversation compact autoFocus onNavigate={closeOnMobile} />
    </div>
  )
}
