/**
 * Self-check for what the chat shows when the chatbot API fails.
 * The storefront has no test runner; Node runs this directly:
 *
 *   node --experimental-strip-types src/lib/chatbotErrors.test.mts
 */
import assert from "node:assert/strict"

import { CHATBOT_UNAVAILABLE_MESSAGE, chatbotErrorMessage, readChatbotReply } from "./chatbotErrors.ts"

const withStatus = (message: string, status: number) => Object.assign(new Error(message), { status })

// The backend's own short 4xx message is shown as written.
assert.equal(
  chatbotErrorMessage(withStatus("Please keep your message under 1,000 characters.", 400)),
  "Please keep your message under 1,000 characters."
)
// Server errors, network failures and unknown values are never shown raw.
assert.equal(chatbotErrorMessage(withStatus("Internal server error: ECONNREFUSED db:5432", 500)), CHATBOT_UNAVAILABLE_MESSAGE)
assert.equal(chatbotErrorMessage(new TypeError("Failed to fetch")), CHATBOT_UNAVAILABLE_MESSAGE)
assert.equal(chatbotErrorMessage(withStatus("Request failed with status 404", 404)), CHATBOT_UNAVAILABLE_MESSAGE)
assert.equal(chatbotErrorMessage("boom"), CHATBOT_UNAVAILABLE_MESSAGE)
assert.equal(chatbotErrorMessage(null), CHATBOT_UNAVAILABLE_MESSAGE)

// A reply is only used when it has text; products default to none.
assert.deepEqual(readChatbotReply({ message: "Hi", products: [{ id: "p1" }] }), { message: "Hi", products: [{ id: "p1" }] })
assert.deepEqual(readChatbotReply({ message: "Hi" }), { message: "Hi", products: [] })
assert.deepEqual(readChatbotReply({ message: "Hi", products: "nope" }), { message: "Hi", products: [] })
for (const bad of [null, undefined, {}, { message: "" }, { message: "  " }, { message: 5 }, "text", []]) {
  assert.equal(readChatbotReply(bad), null, JSON.stringify(bad))
}

console.log("chatbotErrors: ok")
