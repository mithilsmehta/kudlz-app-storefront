import { NextRequest, NextResponse } from "next/server"

import { addNewsletterSubscriber, NewsletterSignupError } from "@/lib/brevo"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: NextRequest) {
  let body: { email?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  const email = typeof body.email === "string" ? body.email.trim() : ""
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    )
  }

  try {
    const { subscribed } = await addNewsletterSubscriber(email)
    return NextResponse.json({ subscribed })
  } catch (e) {
    console.error("Newsletter signup failed:", e)
    const message =
      e instanceof NewsletterSignupError
        ? "We could not subscribe you right now. Please try again in a moment."
        : "Something went wrong. Please try again."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
