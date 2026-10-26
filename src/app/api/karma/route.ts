import { NextRequest, NextResponse } from "next/server"
import { validateKarma } from "@/lib/karma"

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
  const application = validateKarma(body)
  if (typeof application === "string") {
    return NextResponse.json({ error: application }, { status: 400 })
  }
  // Karma has its own explicit opt-in list; never subscribe applicants to marketing.
  const key = process.env.BREVO_API_KEY
  const listId = Number(process.env.BREVO_KARMA_LIST_ID)
  if (!key || !Number.isSafeInteger(listId) || listId <= 0) {
    return NextResponse.json({ error: "Online applications are not open yet. Please email us your Karma application below." }, { status: 503 })
  }
  try {
    const response = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        email: application.email,
        attributes: { KARMA_CITY: application.city, KARMA_ROLE: application.role },
        listIds: [listId],
        updateEnabled: true,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    })
    if (!response.ok) throw new Error("Karma signup rejected")
    return NextResponse.json({ registered: true })
  } catch {
    return NextResponse.json({ error: "We couldn't save your application. Try again or email us below." }, { status: 502 })
  }
}
