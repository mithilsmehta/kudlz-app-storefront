/**
 * What the chat shows when /store/chatbot fails or answers with something
 * unusable. A shopper never sees a status line, a stack or a provider message:
 * only the backend's own short, user-facing 4xx messages (for example "Please
 * keep your message under 1,000 characters.") are passed through.
 */

export const CHATBOT_UNAVAILABLE_MESSAGE =
  "Sorry, I couldn't answer that just now. Please try again in a moment."

export const chatbotErrorMessage = (error: unknown): string => {
  if (!(error instanceof Error)) return CHATBOT_UNAVAILABLE_MESSAGE
  const status = (error as Error & { status?: number }).status
  const clientError = typeof status === "number" && status >= 400 && status < 500
  const generic = /^Request failed with status \d+$/.test(error.message)
  return clientError && !generic && error.message.trim() ? error.message : CHATBOT_UNAVAILABLE_MESSAGE
}

/** A reply the chat can render, or null when the body is not one. */
export const readChatbotReply = (
  body: unknown
): { message: string; products: unknown[] } | null => {
  const reply = body as { message?: unknown; products?: unknown } | null
  if (!reply || typeof reply.message !== "string" || !reply.message.trim()) return null
  return { message: reply.message, products: Array.isArray(reply.products) ? reply.products : [] }
}
