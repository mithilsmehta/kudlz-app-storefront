// h1-check: expected 0 (renders nothing — it only redirects)

import { redirect } from "next/navigation"

import { REFERRALS_ENABLED } from "@/lib/features"

export default async function ReferralInvite({ params }: { params: Promise<{ code: string }> }) {
  // Phase 2 (lib/features.ts): an invite link goes home and carries no code.
  if (!REFERRALS_ENABLED) redirect("/")
  const { code } = await params
  redirect(`/referrals?code=${encodeURIComponent(code.slice(0, 64))}`)
}
