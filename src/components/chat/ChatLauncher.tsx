"use client"

/**
 * "Ask Teddy" — the header button that opens and closes the floating chat
 * panel (ChatWidget). Rendered in TopNav (desktop, immediately left of My Pet)
 * and in the layout's mobile header row. Toggles rather than navigates, so the
 * shopper stays on the page. Styled like the My Pet link beside it.
 *
 * On /chatbot the full conversation is already on the page, so there is no
 * panel to open; the button focuses that page's message field instead.
 */

import { usePageCopy, usePageImage } from "@/lib/useSiteContent"
import { usePathname } from "next/navigation"
import Image from "next/image"
import { useActivePet } from "@/context/ActivePetContext"

import { MessageCircle } from "@/components/icons"
import { CHAT_PANEL_ID } from "@/components/chat/ChatWidget"
import { useChat } from "@/context/ChatContext"

export default function ChatLauncher({ className = "", floating = false }: { className?: string; floating?: boolean }) {
  const t = usePageCopy("chat")
  const name = t("chat.name", "Teddy")
  const img = usePageImage("chat")
  const { isOpen, toggle } = useChat()
  const { petView, activePet } = useActivePet()
  const onChatPage = usePathname() === "/chatbot"
  const expanded = isOpen && !onChatPage

  if (floating && (isOpen || onChatPage)) return null

  const handleClick = () => {
    if (onChatPage) {
      document
        .querySelector<HTMLInputElement>("[data-chat-page] input")
        ?.focus()
      return
    }
    toggle()
  }

  if (floating) {
    const cat = petView === "cats" || (!petView && activePet?.type === "cat")
    return (
      <button
        type="button"
        data-chat-launcher
        onClick={handleClick}
        aria-expanded={false}
        aria-label={t("chat.launcher-label", "Ask {name}, the KUDLZ helper").replace("{name}", name)}
        className={`group fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-end text-kudlz-primary transition-transform hover:-translate-y-1 focus-visible:outline-none md:bottom-6 md:right-6 ${className}`}
      >
        {/* The pill; its right end runs under the mascot, which pokes up above it. */}
        <span
          className={`flex h-12 items-center rounded-full border-2 border-kudlz-coral bg-white pl-5 shadow-[0_10px_24px_-12px_rgba(0,2,90,0.45)] group-focus-visible:ring-2 group-focus-visible:ring-kudlz-coral group-focus-visible:ring-offset-2 md:h-14 md:pl-6 ${
            cat ? "pr-[78px] md:pr-[90px]" : "pr-[116px] md:pr-[138px]"
          }`}
        >
          <span className="whitespace-nowrap text-[16px] font-bold md:text-[17px]">{t("chat.ask", "Ask {name}").replace("{name}", name)}</span>
        </span>
        <Image
          src={cat ? img("chat.launcher-cat", "/images/pets/cat-head.webp") : img("chat.launcher-dog", "/images/pets/dog-head.webp")}
          alt=""
          width={cat ? 105 : 164}
          height={96}
          className={`pointer-events-none absolute bottom-0 h-[72px] w-auto origin-bottom transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 md:h-[84px] ${
            cat ? "-right-1" : "-right-3"
          }`}
        />
      </button>
    )
  }

  return (
    <button
      type="button"
      data-chat-launcher
      onClick={handleClick}
      aria-expanded={expanded}
      aria-controls={expanded ? CHAT_PANEL_ID : undefined}
      className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 max-sm:gap-1 max-sm:px-1 text-kudlz-body transition-colors hover:bg-kudlz-bg hover:text-[var(--kudlz-heading)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary/25 ${
        expanded ? "bg-kudlz-bg text-[var(--kudlz-heading)]" : ""
      } ${className}`}
    >
      {/* The bubble nudges every few seconds and "types" (globals.css chatNudge / chatDot); still while open. */}
      <span
        aria-hidden="true"
        className={`relative flex shrink-0 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 ${
          expanded ? "" : "motion-safe:animate-[chatNudge_5s_ease-in-out_infinite]"
        }`}
      >
        <MessageCircle className="h-5 w-5" />
        <span className="absolute inset-0 flex items-center justify-center gap-[2px] pb-[1px] pl-[1px]">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="h-[2.5px] w-[2.5px] rounded-full bg-current motion-safe:animate-[chatDot_1.4s_ease-in-out_infinite]"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      </span>
      {/* Icon-only on a phone, where the header row is tight. */}
      <span className="whitespace-nowrap text-[14.5px] font-medium max-sm:sr-only">
        {t("chat.ask", "Ask {name}").replace("{name}", name)}
      </span>
    </button>
  )
}
