"use client"
// h1-check: expected 2 (the account overview heading and the section heading are
// separate branches of the profile page and never render together)

import ProfilePage from "@/components/profile-design/Profile"
import { useRequireAuth } from "@/lib/useRequireAuth"

export default function RemindersPage() {
  const { isReady } = useRequireAuth()
  return <ProfilePage remindersOnly remindersReady={isReady} />
}
