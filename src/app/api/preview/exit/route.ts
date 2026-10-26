import { draftMode } from "next/headers"
import { redirect } from "next/navigation"
import { NextRequest } from "next/server"

/**
 * Turns Draft Mode back off. Without this, a browser that once opened a
 * preview link keeps seeing draft content on every future visit — the
 * draft-mode cookie has no natural expiry otherwise.
 */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "/"

  const draft = await draftMode()
  draft.disable()

  redirect(path.startsWith("/") ? path : "/")
}
