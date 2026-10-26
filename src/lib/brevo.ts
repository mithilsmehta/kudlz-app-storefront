/**
 * Brevo contact list signup — newsletter/promotional subscribers only.
 *
 * This is deliberately separate from apps/backend/src/lib/brevo.ts, which sends
 * the signup OTP email. That one sends a single transactional email; this one
 * adds an email address to a marketing list so Brevo's own campaigns/automation
 * (not this codebase) can send to it later. Different job, different API.
 */

const BREVO_CONTACTS_ENDPOINT = "https://api.brevo.com/v3/contacts"

export const BREVO_API_KEY = process.env.BREVO_API_KEY || ""
export const BREVO_LIST_ID = process.env.BREVO_LIST_ID || ""

export const isNewsletterConfigured = (): boolean =>
  Boolean(BREVO_API_KEY) && Boolean(BREVO_LIST_ID)

export class NewsletterSignupError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message)
    this.name = "NewsletterSignupError"
  }
}

/**
 * Adds an email to the newsletter list. `updateEnabled: true` so signing up
 * twice (or re-subscribing after unsubscribing elsewhere) updates the existing
 * contact instead of erroring — a repeat signup should never be a hard failure.
 */
export const addNewsletterSubscriber = async (
  email: string
): Promise<{ subscribed: boolean }> => {
  if (!isNewsletterConfigured()) {
    console.warn(
      `Newsletter signup NOT sent to Brevo (BREVO_API_KEY/BREVO_LIST_ID not configured): ${email}`
    )
    return { subscribed: false }
  }

  let response: Response
  try {
    response = await fetch(BREVO_CONTACTS_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        email,
        listIds: [Number(BREVO_LIST_ID)],
        updateEnabled: true,
      }),
    })
  } catch (e: any) {
    throw new NewsletterSignupError(
      `Could not reach Brevo: ${e?.message ?? "unknown error"}`
    )
  }

  // Brevo returns 204 when updateEnabled merges into an existing contact.
  if (!response.ok && response.status !== 204) {
    const body = await response.text().catch(() => "")
    throw new NewsletterSignupError(
      `Brevo rejected the signup (HTTP ${response.status}): ${body.slice(0, 300)}`,
      response.status
    )
  }

  return { subscribed: true }
}
