"use client"

/**
 * ============================================================
 * KUDLZ — CHATBOT STATE
 * ============================================================
 *
 * One conversation for the whole storefront. It lives in the root layout so
 * the floating panel (components/chat/ChatWidget) and the full /chatbot page
 * render the SAME messages: closing the panel, reopening it, or navigating to
 * another page keeps the conversation. A full reload still starts a new one —
 * nothing is persisted, as before.
 *
 * Sending goes through POST /store/chatbot (sendChatbotMessage); the backend
 * answers from the Medusa catalogue, with Ollama parsing the message when it
 * is enabled server-side. This file only moved here from app/chatbot/page.tsx
 * so both surfaces share it — the request, reply shape and thumbnail lookup
 * are unchanged.
 */

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react"

import { chatbotErrorMessage } from "@/lib/chatbotErrors"
import {
  getProductsByIds,
  isProductAvailable,
  sendChatbotMessage,
  type ChatbotProductRef,
} from "@/lib/api"

/** Earlier turns sent with each message; the backend keeps at most six. */
const HISTORY_TURNS = 6

/** The assistant's name and title, shared by the launcher, the floating
 *  panel and the /chatbot page so the branding cannot drift between them. */
export const CHAT_NAME = "Teddy"
export const CHAT_TITLE = "Teddy → AI pet assistant"

export interface ChatMessage {
  role: "user" | "bot"
  text: string
  products?: ChatbotProductRef[]
}

const INITIAL_MESSAGE: ChatMessage = {
  role: "bot",
  text:
    "Hi! I'm Teddy. Ask me about your dog's or cat's feeding, grooming, behaviour or health, or ask me to find products from our catalogue.",
}

interface ChatContextValue {
  messages: ChatMessage[]
  input: string
  setInput: (value: string) => void
  loading: boolean
  error: string | null
  /** Product id → thumbnail URL (null once looked up and found without one). */
  thumbnails: Record<string, string | null>
  /** Product id → true when Medusa says no variant can be bought right now. */
  soldOut: Record<string, boolean>
  send: (override?: string) => Promise<void>
  /** Floating panel visibility. The /chatbot page ignores it. */
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

const ChatContext = createContext<ChatContextValue | null>(null)

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [thumbnails, setThumbnails] = useState<Record<string, string | null>>({})
  const [soldOut, setSoldOut] = useState<Record<string, boolean>>({})
  const [isOpen, setIsOpen] = useState(false)

  // Read inside callbacks without re-creating them on every state change.
  const loadingRef = useRef(false)
  const thumbnailsRef = useRef(thumbnails)
  thumbnailsRef.current = thumbnails
  const messagesRef = useRef(messages)
  messagesRef.current = messages

  /** Resolves thumbnails (and stock) for products not seen yet. Display only:
   *  a failure just leaves the placeholder image and no stock label. */
  const loadThumbnails = useCallback((products: ChatbotProductRef[]) => {
    const missing = products
      .map((p) => p.id)
      .filter((id) => !(id in thumbnailsRef.current))
    if (!missing.length) return
    // includeUnavailable: the card is already on screen from the chatbot
    // reply, sold out or not — it only needs the picture.
    getProductsByIds(missing, { includeUnavailable: true })
      .then((found) => {
        const next: Record<string, string | null> = {}
        const stock: Record<string, boolean> = {}
        for (const id of missing) next[id] = null
        for (const product of found) {
          next[product.id] = product.thumbnail || product.images?.[0]?.url || null
          stock[product.id] = !isProductAvailable(product)
        }
        setThumbnails((prev) => ({ ...prev, ...next }))
        setSoldOut((prev) => ({ ...prev, ...stock }))
      })
      .catch(() => {})
  }, [])

  const send = useCallback(
    async (override?: string) => {
      const text = (override ?? input).trim()
      if (!text || loadingRef.current) return

      // The turns before this one, minus the canned greeting, so a reply to
      // Teddy's own question ("5 weeks") is understood in context.
      const history = messagesRef.current
        .filter((m) => m !== INITIAL_MESSAGE)
        .slice(-HISTORY_TURNS)
        .map((m) => ({ role: m.role, text: m.text }))

      setMessages((prev) => [...prev, { role: "user", text }])
      setInput("")
      setError(null)
      loadingRef.current = true
      setLoading(true)

      try {
        const reply = await sendChatbotMessage(text, history)
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: reply.message, products: reply.products },
        ])
        if (reply.products?.length) loadThumbnails(reply.products)
      } catch (e) {
        setError(chatbotErrorMessage(e))
      } finally {
        loadingRef.current = false
        setLoading(false)
      }
    },
    [input, loadThumbnails]
  )

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen((value) => !value), [])

  const value = useMemo<ChatContextValue>(
    () => ({
      messages,
      input,
      setInput,
      loading,
      error,
      thumbnails,
      soldOut,
      send,
      isOpen,
      open,
      close,
      toggle,
    }),
    [messages, input, loading, error, thumbnails, soldOut, send, isOpen, open, close, toggle]
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext)
  if (!context) throw new Error("useChat must be used inside <ChatProvider>")
  return context
}
