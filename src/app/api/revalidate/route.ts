import { revalidateTag } from "next/cache"
import { NextRequest, NextResponse } from "next/server"

import { decideRevalidation } from "@/lib/revalidate"

/**
 * On-demand cache refresh, called by the Medusa backend after catalogue changes
 * and by Strapi's webhook after content changes. The rules (secret, allowed
 * tags, Strapi's body shape) live in lib/revalidate.ts.
 *
 * revalidateTag also invalidates the prerendered pages that used the tagged
 * fetches, so the next visit regenerates them.
 *
 * Per task: with more than one storefront task, each keeps its own cache and
 * only the task that receives this call is refreshed; the others catch up on
 * their revalidate TTL.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const decision = decideRevalidation(req.headers.get("x-revalidate-secret"), body, process.env.REVALIDATE_SECRET)

  if (decision.status !== 200) {
    return NextResponse.json({ ok: false, error: decision.error }, { status: decision.status })
  }

  decision.tags.forEach((tag) => revalidateTag(tag))
  return NextResponse.json({ ok: true, tags: decision.tags })
}
