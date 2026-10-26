import { draftMode } from "next/headers"
import { redirect } from "next/navigation"
import { NextRequest } from "next/server"

/**
 * Entered from Strapi's "Preview" button (config/admin.ts's preview.config.handler
 * builds this URL). Turns on Next.js Draft Mode — which every fetch in
 * lib/strapi.ts checks via withDraftStatus() — then sends the browser on to the
 * actual page, now showing unpublished edits.
 *
 * The secret gate exists because Draft Mode reveals unpublished content: without
 * it, anyone who learns this URL pattern could view drafts before they're public.
 */
export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret")
  const path = req.nextUrl.searchParams.get("path") || "/"

  if (!process.env.PREVIEW_SECRET || secret !== process.env.PREVIEW_SECRET) {
    return new Response("Invalid preview secret", { status: 401 })
  }

  // Only ever redirect within this site — an open redirect otherwise, since
  // `path` is attacker-controlled if the secret ever leaks.
  if (!path.startsWith("/")) {
    return new Response("Invalid path", { status: 400 })
  }

  const draft = await draftMode()
  draft.enable()

  redirect(path)
}
